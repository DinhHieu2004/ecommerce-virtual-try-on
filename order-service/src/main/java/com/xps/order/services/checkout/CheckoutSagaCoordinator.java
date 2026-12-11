package com.xps.order.services.checkout;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import com.xps.order.clients.PaymentClient;
import com.xps.order.clients.PromotionClient;
import com.xps.order.dto.payment.CreatePaymentRequest;
import com.xps.order.dto.payment.PaymentCheckoutResponse;
import com.xps.order.dto.payment.PaymentResponse;
import com.xps.order.dto.request.VoucherUsageRequest;
import com.xps.order.entity.CheckoutCompensationStatus;
import com.xps.order.entity.CheckoutSaga;
import com.xps.order.entity.CheckoutSagaOrder;
import com.xps.order.entity.CheckoutSagaState;
import com.xps.order.entity.Order;
import com.xps.order.entity.OrderStatus;
import com.xps.order.entity.PaymentMethod;
import com.xps.order.repositories.CheckoutCompensationTaskRepository;
import com.xps.order.services.OrderLifecycleService;
import com.xps.order.services.checkout.CheckoutSagaService.StockDecision;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
public class CheckoutSagaCoordinator {
    private final CheckoutSagaService sagaService;
    private final CheckoutCompensationService compensationService;
    private final CheckoutCompensationTaskRepository compensationTaskRepository;
    private final PromotionClient promotionClient;
    private final PaymentClient paymentClient;
    private final OrderLifecycleService orderLifecycleService;
    private final long stockTimeoutSeconds;
    private final long paymentTimeoutSeconds;
    private final long compensationTimeoutSeconds;

    public CheckoutSagaCoordinator(
            CheckoutSagaService sagaService,
            CheckoutCompensationService compensationService,
            CheckoutCompensationTaskRepository compensationTaskRepository,
            PromotionClient promotionClient,
            PaymentClient paymentClient,
            OrderLifecycleService orderLifecycleService,
            @Value("${app.checkout.stock-timeout-seconds:120}") long stockTimeoutSeconds,
            @Value("${app.checkout.payment-timeout-seconds:900}") long paymentTimeoutSeconds,
            @Value("${app.checkout.compensation-timeout-seconds:1800}") long compensationTimeoutSeconds) {
        this.sagaService = sagaService;
        this.compensationService = compensationService;
        this.compensationTaskRepository = compensationTaskRepository;
        this.promotionClient = promotionClient;
        this.paymentClient = paymentClient;
        this.orderLifecycleService = orderLifecycleService;
        this.stockTimeoutSeconds = stockTimeoutSeconds;
        this.paymentTimeoutSeconds = paymentTimeoutSeconds;
        this.compensationTimeoutSeconds = compensationTimeoutSeconds;
    }

    /**
     * Tiếp nhận kết quả giữ kho cho từng đơn trong Saga:
     * - Nếu có đơn thất bại -> đưa Saga sang bồi hoàn (enqueueForSaga).
     * - Nếu toàn bộ các đơn trong Saga đã giữ kho xong -> chạy tiếp pha Voucher & Payment.
     */
    public boolean handleStockResult(String orderId, boolean success, String failureCode) {
        StockDecision decision = sagaService.recordStockResult(orderId, success, failureCode);
        if (decision.compensate()) {
            compensationService.enqueueForSaga(decision.sagaId());
        }
        if (decision.continueSaga()) {
            continueAfterStock(decision.sagaId());
        }
        return decision.handled();
    }

    /**
     * Chạy các bước tiếp theo sau khi tất cả đơn trong Saga đều giữ kho thành công:
     * 1. Ghi nhận dùng voucher (nếu có).
     * 2. Tạo giao dịch thanh toán ở payment-service.
     * 3. Nếu là COD thì xác nhận đơn ngay; nếu xảy ra lỗi thì kích hoạt bồi hoàn.
     */
    public void continueAfterStock(String sagaId) {
        CheckoutSaga saga = sagaService.requireSaga(sagaId);
        if (saga.getState() != CheckoutSagaState.STOCK_RESERVED
                && saga.getState() != CheckoutSagaState.VOUCHER_RESERVED
                && saga.getState() != CheckoutSagaState.PAYMENT_PENDING) {
            return;
        }
        try {
            reserveVoucherIfRequired(saga);
            createPayments(saga);
            if (saga.getPaymentMethod() == PaymentMethod.COD) {
                confirmCodOrders(saga);
            }
        } catch (Exception exception) {
            log.warn("Checkout saga {} failed while progressing", sagaId, exception);
            sagaService.fail(sagaId, "CHECKOUT_STEP_FAILED", exception.getMessage());
            compensationService.enqueueForSaga(sagaId);
        }
    }

    /**
     * Ghi nhận lượt sử dụng voucher sang marketing-service cho từng đơn trong Saga.
     */
    private void reserveVoucherIfRequired(CheckoutSaga saga) {
        if (saga.isVoucherReserved()) {
            return;
        }
        List<CheckoutSagaOrder> sagaOrders = sagaService.orders(saga.getSagaId());
        if (saga.getVoucherCode() != null && !saga.getVoucherCode().isBlank()) {
            for (CheckoutSagaOrder sagaOrder : sagaOrders) {
                if (sagaOrder.isVoucherReserved()) {
                    continue;
                }
                Order order = sagaService.requireOrder(sagaOrder.getOrderId());
                BigDecimal discount =
                        order.getTotalAmount().subtract(order.getTotalPrice()).max(BigDecimal.ZERO);
                var response = promotionClient.recordVoucherUsage(VoucherUsageRequest.builder()
                        .orderId(order.getOrderId())
                        .userId(order.getUserId())
                        .voucherCode(saga.getVoucherCode())
                        .orderAmount(order.getTotalAmount())
                        .discountAmount(discount)
                        .build());
                if (response == null || response.getCode() != 1000) {
                    throw new IllegalStateException("Voucher reservation was not acknowledged");
                }
                sagaService.markVoucherReserved(saga.getSagaId(), order.getOrderId());
            }
        }
        sagaService.completeVoucherPhase(saga.getSagaId());
    }

    /**
     * Gọi payment-service tạo bản ghi thanh toán (và link VNPAY nếu là VNPAY) cho từng đơn thuộc Saga.
     */
    private void createPayments(CheckoutSaga saga) {
        for (CheckoutSagaOrder sagaOrder : sagaService.orders(saga.getSagaId())) {
            if (sagaOrder.isPaymentCreated()) {
                continue;
            }
            Order order = sagaService.requireOrder(sagaOrder.getOrderId());
            var response = paymentClient.createPayment(CreatePaymentRequest.builder()
                    .orderId(order.getOrderId())
                    .userId(order.getUserId())
                    .paymentMethod(saga.getPaymentMethod())
                    .amount(order.getTotalPrice())
                    .description("Order checkout " + order.getOrderId())
                    .returnUrl(saga.getReturnUrl())
                    .cancelUrl(saga.getCancelUrl())
                    .ipAddress(saga.getIpAddress())
                    .build());
            PaymentCheckoutResponse checkout = response == null ? null : response.getResult();
            PaymentResponse payment = checkout == null ? null : checkout.getPayment();
            if (response == null || response.getCode() != 1000 || payment == null) {
                throw new IllegalStateException("Payment creation was not acknowledged");
            }
            String paymentUrl = checkout.getRedirectUrl();
            if (paymentUrl == null || paymentUrl.isBlank()) {
                paymentUrl = payment.getPaymentUrl();
            }
            sagaService.markPaymentCreated(saga.getSagaId(), order.getOrderId(), payment, paymentUrl);
        }
    }

    /**
     * Với đơn COD: không cần chờ cổng thanh toán nên xác nhận ngay sang CONFIRMED và ghi Outbox ORDER_CONFIRMED.
     */
    private void confirmCodOrders(CheckoutSaga saga) {
        for (CheckoutSagaOrder sagaOrder : sagaService.orders(saga.getSagaId())) {
            Order order = sagaService.requireOrder(sagaOrder.getOrderId());
            if (order.getStatus() == OrderStatus.PENDING || order.getStatus() == OrderStatus.CREATED) {
                order.setStatus(OrderStatus.CONFIRMED);
                orderLifecycleService.saveConfirmedOrder(order);
            }
        }
        sagaService.markConfirmed(saga.getSagaId());
    }

    /**
     * Job định kỳ xử lý các Saga bị treo/quá hạn (timeout giữ kho, timeout thanh toán hoặc kẹt ở bước trung gian).
     */
    @Scheduled(fixedDelayString = "${app.checkout.reconciliation-delay-ms:30000}")
    public void reconcileTimedOutSagas() {
        Instant now = Instant.now();
        sagaService
                .findTimedOut(CheckoutSagaState.STOCK_PENDING, now.minusSeconds(stockTimeoutSeconds))
                .forEach(saga -> timeoutAndCompensate(saga, "STOCK_TIMEOUT"));
        sagaService
                .findTimedOut(CheckoutSagaState.PAYMENT_PENDING, now.minusSeconds(paymentTimeoutSeconds))
                .forEach(saga -> timeoutAndCompensate(saga, "PAYMENT_TIMEOUT"));
        sagaService
                .findTimedOut(CheckoutSagaState.STOCK_RESERVED, now.minusSeconds(stockTimeoutSeconds))
                .forEach(saga -> continueAfterStock(saga.getSagaId()));
        sagaService
                .findTimedOut(CheckoutSagaState.VOUCHER_RESERVED, now.minusSeconds(stockTimeoutSeconds))
                .forEach(saga -> continueAfterStock(saga.getSagaId()));
        sagaService
                .findTimedOut(CheckoutSagaState.COMPENSATING, now.minusSeconds(compensationTimeoutSeconds))
                .forEach(saga -> {
                    if (compensationTaskRepository.existsBySagaIdAndStatus(
                            saga.getSagaId(), CheckoutCompensationStatus.DEAD)) {
                        sagaService.markManualReview(saga.getSagaId(), "Compensation retries exhausted");
                    } else if (!compensationTaskRepository.existsBySagaIdAndStatusNot(
                            saga.getSagaId(), CheckoutCompensationStatus.COMPLETED)) {
                        sagaService.markCompensated(saga.getSagaId());
                    } else {
                        compensationService.enqueueForSaga(saga.getSagaId());
                    }
                });
    }

    private void timeoutAndCompensate(CheckoutSaga saga, String code) {
        sagaService.fail(saga.getSagaId(), code, "Saga timed out in state " + saga.getState());
        compensationService.enqueueForSaga(saga.getSagaId());
    }
}
