package com.xps.payment.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.xps.payment.dto.request.CreatePaymentRequest;
import com.xps.payment.dto.request.RefundPaymentRequest;
import com.xps.payment.entity.Payment;
import com.xps.payment.entity.PaymentMethod;
import com.xps.payment.entity.PaymentStatus;
import com.xps.payment.exception.AppException;
import com.xps.payment.kafka.producer.PaymentOutboxService;
import com.xps.payment.repository.PaymentRepository;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    @Mock
    PaymentRepository paymentRepository;

    @Mock
    VnpayService vnpayService;

    @Mock
    PaymentOutboxService paymentOutboxService;

    @InjectMocks
    PaymentService paymentService;

    @Test
    void duplicateOrderWithDifferentAmountIsRejected() {
        Payment existing = payment(PaymentStatus.PENDING);
        when(paymentRepository.findByOrderIdForUpdate("order-1")).thenReturn(Optional.of(existing));
        CreatePaymentRequest request = CreatePaymentRequest.builder()
                .orderId("order-1")
                .userId("user-1")
                .paymentMethod(PaymentMethod.VNPAY)
                .amount(new BigDecimal("1.00"))
                .build();

        assertThrows(AppException.class, () -> paymentService.createPayment(request));
    }

    @Test
    void refundPendingPaymentCanBeCompletedAndEmitsOutboxEvent() {
        Payment existing = payment(PaymentStatus.REFUND_PENDING);
        when(paymentRepository.findByPaymentIdForUpdate("payment-1")).thenReturn(Optional.of(existing));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(invocation -> invocation.getArgument(0));
        RefundPaymentRequest request = RefundPaymentRequest.builder()
                .issueType("RETURN")
                .issueId("return-1")
                .reason("accepted return")
                .build();

        var result = paymentService.completeRefund("payment-1", request);

        assertEquals(PaymentStatus.REFUNDED, result.getPaymentStatus());
        verify(paymentOutboxService).enqueue(eq(PaymentOutboxService.PAYMENT_REFUND_COMPLETED), eq("order-1"), any());
    }

    private Payment payment(PaymentStatus status) {
        Instant now = Instant.now();
        return Payment.builder()
                .paymentId("payment-1")
                .paymentCode("PAY-001")
                .orderId("order-1")
                .userId("user-1")
                .amount(new BigDecimal("125000.00"))
                .paymentMethod(PaymentMethod.VNPAY)
                .paymentStatus(status)
                .createdAt(now)
                .updatedAt(now)
                .build();
    }
}
