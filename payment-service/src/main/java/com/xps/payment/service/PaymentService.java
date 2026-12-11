package com.xps.payment.service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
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
import com.xps.payment.kafka.producer.PaymentOutboxService;
import com.xps.payment.repository.PaymentRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final VnpayService vnpayService;
    private final PaymentOutboxService paymentOutboxService;

    /**
     * Tạo bản ghi thanh toán cho đơn hàng (hỗ trợ idempotency theo orderId);
     * nếu là VNPAY sẽ sinh thêm URL chuyển hướng sang cổng thanh toán.
     */
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public PaymentCheckoutResponse createPayment(CreatePaymentRequest request) {
        validateRequest(request);

        String userId = request.getUserId();
        Payment existing =
                paymentRepository.findByOrderIdForUpdate(request.getOrderId()).orElse(null);
        if (existing != null) {
            assertSamePaymentRequest(existing, request);
            if (existing.getPaymentStatus() == PaymentStatus.FAILED
                    || existing.getPaymentStatus() == PaymentStatus.CANCELED) {
                existing.setPaymentStatus(
                        request.getPaymentMethod() == PaymentMethod.COD ? PaymentStatus.UNPAID : PaymentStatus.PENDING);
                existing.setPaymentCode(generatePaymentCode());
                existing.setGatewayTransactionId(null);
                existing.setPaymentUrl(null);
                existing.setUpdatedAt(Instant.now());
                existing = paymentRepository.save(existing);
                return finishCheckout(existing, request);
            }
            return checkoutResponse(existing);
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
        return finishCheckout(payment, request);
    }

    public PaymentResponse getPayment(String paymentId) {
        Payment payment = findPayment(paymentId);
        requirePaymentAccess(payment);
        return toResponse(payment);
    }

    public List<PaymentResponse> getPaymentsByOrderId(String orderId) {
        List<Payment> payments = paymentRepository.findAllByOrderIdOrderByCreatedAtDesc(orderId);
        payments.forEach(this::requirePaymentAccess);
        return payments.stream().map(this::toResponse).toList();
    }

    public PaymentResponse getLatestByOrderId(String orderId) {
        return paymentRepository.findAllByOrderIdOrderByCreatedAtDesc(orderId).stream()
                .findFirst()
                .map(this::toResponse)
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));
    }

    /**
     * Xử lý callback (Return / IPN) từ VNPAY: xác thực chữ ký, cập nhật PAID hoặc FAILED
     * rồi ghi sự kiện vào PaymentOutboxService để đẩy sang Kafka cho order-service.
     */
    @Transactional
    public PaymentResponse handleVnpayCallback(String paymentId, Map<String, String> params) {
        Payment payment = findPaymentForUpdate(paymentId);

        if (payment.getPaymentMethod() != PaymentMethod.VNPAY) {
            throw new AppException(ErrorCode.PAYMENT_INVALID_METHOD);
        }

        if (payment.getPaymentStatus() == PaymentStatus.PAID || payment.getPaymentStatus() == PaymentStatus.FAILED) {
            return toResponse(payment);
        }

        if (!vnpayService.verifySignature(params) || !vnpayService.matchesPayment(payment, params)) {
            throw new AppException(ErrorCode.PAYMENT_CALLBACK_INVALID);
        }

        String responseCode = params.getOrDefault("vnp_ResponseCode", "");
        String transactionStatus = params.getOrDefault("vnp_TransactionStatus", "");
        String transactionNo = params.getOrDefault("vnp_TransactionNo", "");

        if (isSuccessCode(responseCode, transactionStatus) && StringUtils.hasText(transactionNo)) {
            return markPaid(payment, transactionNo);
        }

        payment.setPaymentStatus(PaymentStatus.FAILED);
        payment.setUpdatedAt(Instant.now());
        paymentRepository.save(payment);
        paymentOutboxService.enqueue(
                PaymentOutboxService.PAYMENT_FAILED,
                payment.getOrderId(),
                new PaymentFailedEvent(
                        payment.getPaymentId(),
                        payment.getOrderId(),
                        payment.getUserId(),
                        payment.getPaymentMethod() != null
                                ? payment.getPaymentMethod().name()
                                : null,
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

        if (payment.getPaymentStatus() != PaymentStatus.UNPAID) {
            throw new AppException(ErrorCode.PAYMENT_INVALID_STATUS);
        }

        return markPaid(payment, null);
    }

    @Transactional
    public PaymentResponse completeRefund(String paymentId, RefundPaymentRequest request) {
        Payment payment = findPaymentForUpdate(paymentId);

        if (payment.getPaymentStatus() == PaymentStatus.REFUNDED) {
            return toResponse(payment);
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

        paymentOutboxService.enqueue(
                PaymentOutboxService.PAYMENT_REFUND_COMPLETED,
                payment.getOrderId(),
                new PaymentRefundCompletedEvent(
                        request.getIssueType(), request.getIssueId(), payment.getOrderId(), payment.getRefundedAt()));

        return toResponse(payment);
    }

    @Transactional
    public PaymentResponse requestRefund(String paymentId, String reason) {
        Payment payment = findPaymentForUpdate(paymentId);

        if (payment.getPaymentStatus() == PaymentStatus.REFUNDED) {
            throw new AppException(ErrorCode.PAYMENT_ALREADY_REFUNDED);
        }

        if (payment.getPaymentStatus() == PaymentStatus.REFUND_PENDING) {
            return toResponse(payment);
        }

        if (payment.getPaymentStatus() != PaymentStatus.PAID) {
            throw new AppException(ErrorCode.PAYMENT_REFUND_NOT_ALLOWED);
        }

        payment.setPaymentStatus(PaymentStatus.REFUND_PENDING);
        payment.setRefundReason(reason);
        payment.setUpdatedAt(Instant.now());
        paymentRepository.save(payment);
        return toResponse(payment);
    }

    @Transactional
    public void requestRefundByOrder(String orderId, String requesterId, String reason) {
        Payment payment = paymentRepository
                .findByOrderIdForUpdate(orderId)
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));
        if (!payment.getUserId().equals(requesterId)) {
            throw new AppException(ErrorCode.PAYMENT_ORDER_CONFLICT);
        }
        if (payment.getPaymentStatus() == PaymentStatus.REFUND_PENDING
                || payment.getPaymentStatus() == PaymentStatus.REFUNDED) {
            return;
        }
        if (payment.getPaymentStatus() != PaymentStatus.PAID) {
            throw new AppException(ErrorCode.PAYMENT_REFUND_NOT_ALLOWED);
        }
        payment.setPaymentStatus(PaymentStatus.REFUND_PENDING);
        payment.setRefundReason(reason);
        payment.setUpdatedAt(Instant.now());
        paymentRepository.save(payment);
    }

    @Transactional
    public PaymentResponse cancelByOrderId(String orderId) {
        Payment payment = paymentRepository
                .findByOrderIdForUpdate(orderId)
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));
        if (payment.getPaymentStatus() == PaymentStatus.CANCELED
                || payment.getPaymentStatus() == PaymentStatus.REFUNDED
                || payment.getPaymentStatus() == PaymentStatus.REFUND_PENDING) {
            return toResponse(payment);
        }
        if (payment.getPaymentStatus() == PaymentStatus.PAID) {
            payment.setPaymentStatus(PaymentStatus.REFUND_PENDING);
            payment.setRefundReason("Checkout compensation after payment creation");
        } else {
            payment.setPaymentStatus(PaymentStatus.CANCELED);
        }
        payment.setUpdatedAt(Instant.now());
        return toResponse(paymentRepository.save(payment));
    }

    private PaymentResponse markPaid(Payment payment, String transactionId) {
        payment.setPaymentStatus(PaymentStatus.PAID);
        payment.setPaidAt(Instant.now());
        payment.setGatewayTransactionId(transactionId);
        payment.setUpdatedAt(Instant.now());
        paymentRepository.save(payment);

        paymentOutboxService.enqueue(
                PaymentOutboxService.PAYMENT_COMPLETED,
                payment.getOrderId(),
                new PaymentCompletedEvent(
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
        if (!StringUtils.hasText(request.getUserId())) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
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

    private void assertSamePaymentRequest(Payment existing, CreatePaymentRequest request) {
        if (!existing.getUserId().equals(request.getUserId())
                || existing.getAmount().compareTo(request.getAmount()) != 0
                || existing.getPaymentMethod() != request.getPaymentMethod()) {
            throw new AppException(ErrorCode.PAYMENT_ORDER_CONFLICT);
        }
    }

    private PaymentCheckoutResponse finishCheckout(Payment payment, CreatePaymentRequest request) {
        if (request.getPaymentMethod() == PaymentMethod.VNPAY) {
            payment.setPaymentUrl(vnpayService.buildPaymentUrl(
                    payment, request.getIpAddress(), request.getReturnUrl(), request.getCancelUrl()));
            payment = paymentRepository.save(payment);
        }
        return checkoutResponse(payment);
    }

    private PaymentCheckoutResponse checkoutResponse(Payment payment) {
        return PaymentCheckoutResponse.builder()
                .payment(toResponse(payment))
                .redirectUrl(payment.getPaymentUrl())
                .build();
    }

    private void requirePaymentAccess(Payment payment) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        boolean administrator = authentication != null
                && authentication.getAuthorities().stream()
                        .anyMatch(authority -> "ADMIN".equals(authority.getAuthority()));
        if (authentication == null || (!administrator && !payment.getUserId().equals(authentication.getName()))) {
            throw new AppException(ErrorCode.PAYMENT_ACCESS_DENIED);
        }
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
