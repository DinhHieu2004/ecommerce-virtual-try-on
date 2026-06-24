package com.xps.payment.service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.xps.payment.dto.request.CreatePaymentRequest;
import com.xps.payment.dto.request.RefundPaymentRequest;
import com.xps.payment.dto.response.PaymentCheckoutResponse;
import com.xps.payment.dto.response.PaymentResponse;
import com.xps.payment.entity.Payment;
import com.xps.payment.entity.PaymentMethod;
import com.xps.payment.entity.PaymentStatus;
import com.xps.payment.exception.AppException;
import com.xps.payment.exception.ErrorCode;
import com.xps.payment.kafka.dto.PaymentCompletedEvent;
import com.xps.payment.kafka.dto.PaymentFailedEvent;
import com.xps.payment.kafka.dto.PaymentRefundCompletedEvent;
import com.xps.payment.kafka.producer.PaymentEventProducer;
import com.xps.payment.repository.PaymentRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final VnpayService vnpayService;
    private final PaymentEventProducer paymentEventProducer;

    @Transactional
    public PaymentCheckoutResponse createPayment(CreatePaymentRequest request) {
        validateRequest(request);

        String userId = resolveUserId(request.getUserId());
        List<Payment> existingPayments = paymentRepository.findAllByOrderIdOrderByCreatedAtDesc(request.getOrderId());
        if (!existingPayments.isEmpty()) {
            Payment latest = existingPayments.getFirst();
            if (latest.getPaymentStatus() == PaymentStatus.PENDING
                    || latest.getPaymentStatus() == PaymentStatus.UNPAID
                    || latest.getPaymentStatus() == PaymentStatus.REFUND_PENDING) {
                return PaymentCheckoutResponse.builder()
                        .payment(toResponse(latest))
                        .redirectUrl(latest.getPaymentUrl())
                        .build();
            }
        }

        Payment payment = Payment.builder()
                .orderId(request.getOrderId())
                .userId(userId)
                .amount(request.getAmount())
                .paymentMethod(request.getPaymentMethod())
                .paymentStatus(
                        request.getPaymentMethod() == PaymentMethod.COD ? PaymentStatus.UNPAID : PaymentStatus.PENDING)
                .paymentCode(generatePaymentCode())
                .description(request.getDescription())
                .returnUrl(request.getReturnUrl())
                .cancelUrl(request.getCancelUrl())
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();

        payment = paymentRepository.save(payment);

        if (request.getPaymentMethod() == PaymentMethod.VNPAY) {
            String paymentUrl = vnpayService.buildPaymentUrl(
                    payment, request.getIpAddress(), request.getReturnUrl(), request.getCancelUrl());
            payment.setPaymentUrl(paymentUrl);
            payment = paymentRepository.save(payment);
        }

        return PaymentCheckoutResponse.builder()
                .payment(toResponse(payment))
                .redirectUrl(payment.getPaymentUrl())
                .build();
    }

    public PaymentResponse getPayment(String paymentId) {
        return toResponse(findPayment(paymentId));
    }

    public List<PaymentResponse> getPaymentsByOrderId(String orderId) {
        return paymentRepository.findAllByOrderIdOrderByCreatedAtDesc(orderId).stream()
                .map(this::toResponse)
                .toList();
    }

    public PaymentResponse getLatestByOrderId(String orderId) {
        return paymentRepository.findAllByOrderIdOrderByCreatedAtDesc(orderId).stream()
                .findFirst()
                .map(this::toResponse)
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));
    }

    @Transactional
    public PaymentResponse handleVnpayCallback(String paymentId, Map<String, String> params) {
        Payment payment = findPaymentForUpdate(paymentId);

        if (payment.getPaymentMethod() != PaymentMethod.VNPAY) {
            throw new AppException(ErrorCode.PAYMENT_INVALID_METHOD);
        }

        if (payment.getPaymentStatus() == PaymentStatus.PAID || payment.getPaymentStatus() == PaymentStatus.FAILED) {
            return toResponse(payment);
        }

        if (!vnpayService.verifySignature(params)) {
            throw new AppException(ErrorCode.PAYMENT_CALLBACK_INVALID);
        }

        String responseCode = params.getOrDefault("vnp_ResponseCode", "");
        String transactionStatus = params.getOrDefault("vnp_TransactionStatus", "");
        String transactionNo = params.getOrDefault("vnp_TransactionNo", "");

        if (isSuccessCode(responseCode, transactionStatus)) {
            return markPaid(payment, transactionNo);
        }

        payment.setPaymentStatus(PaymentStatus.FAILED);
        payment.setUpdatedAt(Instant.now());
        paymentRepository.save(payment);
        paymentEventProducer.publishPaymentFailed(new PaymentFailedEvent(
                payment.getPaymentId(),
                payment.getOrderId(),
                payment.getUserId(),
                payment.getPaymentMethod() != null ? payment.getPaymentMethod().name() : null,
                payment.getAmount(),
                "VNPAY callback reported unsuccessful payment",
                payment.getUpdatedAt()));
        return toResponse(payment);
    }

    @Transactional
    public PaymentResponse collectCodPayment(String paymentId) {
        Payment payment = findPaymentForUpdate(paymentId);

        if (payment.getPaymentMethod() != PaymentMethod.COD) {
            throw new AppException(ErrorCode.PAYMENT_INVALID_METHOD);
        }

        if (payment.getPaymentStatus() == PaymentStatus.PAID) {
            return toResponse(payment);
        }

        return markPaid(payment, null);
    }

    @Transactional
    public PaymentResponse completeRefund(String paymentId, RefundPaymentRequest request) {
        Payment payment = findPaymentForUpdate(paymentId);

        if (payment.getPaymentStatus() == PaymentStatus.REFUNDED) {
            throw new AppException(ErrorCode.PAYMENT_ALREADY_REFUNDED);
        }

        if (payment.getPaymentStatus() != PaymentStatus.PAID
                && payment.getPaymentStatus() != PaymentStatus.REFUND_PENDING) {
            throw new AppException(ErrorCode.PAYMENT_REFUND_NOT_ALLOWED);
        }

        payment.setPaymentStatus(PaymentStatus.REFUNDED);
        payment.setRefundedAt(Instant.now());
        payment.setRefundReason(request.getReason());
        payment.setUpdatedAt(Instant.now());
        paymentRepository.save(payment);

        paymentEventProducer.publishPaymentRefundCompleted(new PaymentRefundCompletedEvent(
                request.getIssueType(), request.getIssueId(), payment.getOrderId(), payment.getRefundedAt()));

        return toResponse(payment);
    }

    @Transactional
    public PaymentResponse requestRefund(String paymentId, String reason) {
        Payment payment = findPaymentForUpdate(paymentId);

        if (payment.getPaymentStatus() == PaymentStatus.REFUNDED) {
            throw new AppException(ErrorCode.PAYMENT_ALREADY_REFUNDED);
        }

        payment.setPaymentStatus(PaymentStatus.REFUND_PENDING);
        payment.setRefundReason(reason);
        payment.setUpdatedAt(Instant.now());
        paymentRepository.save(payment);
        return toResponse(payment);
    }

    private PaymentResponse markPaid(Payment payment, String transactionId) {
        payment.setPaymentStatus(PaymentStatus.PAID);
        payment.setPaidAt(Instant.now());
        payment.setGatewayTransactionId(transactionId);
        payment.setUpdatedAt(Instant.now());
        paymentRepository.save(payment);

        paymentEventProducer.publishPaymentCompleted(new PaymentCompletedEvent(
                payment.getPaymentId(),
                payment.getOrderId(),
                payment.getUserId(),
                payment.getPaymentMethod().name(),
                payment.getAmount(),
                transactionId,
                payment.getPaidAt()));

        return toResponse(payment);
    }

    private boolean isSuccessCode(String responseCode, String transactionStatus) {
        return "00".equals(responseCode) && ("00".equals(transactionStatus) || !StringUtils.hasText(transactionStatus));
    }

    private void validateRequest(CreatePaymentRequest request) {
        if (request == null) {
            throw new AppException(ErrorCode.INVALID_KEY);
        }
        if (!StringUtils.hasText(request.getOrderId())) {
            throw new AppException(ErrorCode.PAYMENT_ORDER_REQUIRED);
        }
        if (request.getAmount() == null || request.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new AppException(ErrorCode.PAYMENT_AMOUNT_INVALID);
        }
        if (request.getPaymentMethod() == null) {
            throw new AppException(ErrorCode.PAYMENT_INVALID_METHOD);
        }
    }

    private Payment findPayment(String paymentId) {
        return paymentRepository.findById(paymentId).orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));
    }

    private Payment findPaymentForUpdate(String paymentId) {
        return paymentRepository
                .findByPaymentIdForUpdate(paymentId)
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));
    }

    private String resolveUserId(String requestedUserId) {
        if (StringUtils.hasText(requestedUserId)) {
            return requestedUserId;
        }

        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && StringUtils.hasText(authentication.getName())) {
            return authentication.getName();
        }

        return null;
    }

    private String generatePaymentCode() {
        return "PAY-" + Instant.now().toEpochMilli() + "-"
                + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
    }

    private PaymentResponse toResponse(Payment payment) {
        return PaymentResponse.builder()
                .paymentId(payment.getPaymentId())
                .orderId(payment.getOrderId())
                .userId(payment.getUserId())
                .amount(payment.getAmount())
                .paymentMethod(payment.getPaymentMethod())
                .paymentStatus(payment.getPaymentStatus())
                .paymentCode(payment.getPaymentCode())
                .paymentUrl(payment.getPaymentUrl())
                .gatewayTransactionId(payment.getGatewayTransactionId())
                .description(payment.getDescription())
                .refundReason(payment.getRefundReason())
                .createdAt(payment.getCreatedAt())
                .updatedAt(payment.getUpdatedAt())
                .paidAt(payment.getPaidAt())
                .refundedAt(payment.getRefundedAt())
                .build();
    }
}
