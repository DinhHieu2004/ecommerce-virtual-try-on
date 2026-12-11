package com.xps.order.services.checkout;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.order.dto.payment.PaymentResponse;
import com.xps.order.entity.CheckoutSaga;
import com.xps.order.entity.CheckoutSagaOrder;
import com.xps.order.entity.CheckoutSagaState;
import com.xps.order.entity.Order;
import com.xps.order.entity.OrderStatus;
import com.xps.order.entity.PaymentStatus;
import com.xps.order.repositories.CheckoutSagaOrderRepository;
import com.xps.order.repositories.CheckoutSagaRepository;
import com.xps.order.repositories.OrderRepository;

@Service
public class CheckoutSagaService {
    private final CheckoutSagaRepository sagaRepository;
    private final CheckoutSagaOrderRepository sagaOrderRepository;
    private final OrderRepository orderRepository;

    public CheckoutSagaService(
            CheckoutSagaRepository sagaRepository,
            CheckoutSagaOrderRepository sagaOrderRepository,
            OrderRepository orderRepository) {
        this.sagaRepository = sagaRepository;
        this.sagaOrderRepository = sagaOrderRepository;
        this.orderRepository = orderRepository;
    }

    public Optional<CheckoutSaga> findByCheckoutId(String checkoutId, String userId) {
        return sagaRepository.findByCheckoutIdAndUserId(checkoutId, userId);
    }

    public CheckoutSaga requireSaga(String sagaId) {
        return sagaRepository
                .findById(sagaId)
                .orElseThrow(() -> new IllegalArgumentException("Checkout saga not found"));
    }

    public List<CheckoutSagaOrder> orders(String sagaId) {
        return sagaOrderRepository.findAllBySagaId(sagaId);
    }

    public Order requireOrder(String orderId) {
        return orderRepository
                .findByOrderIdWithItems(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Checkout order not found"));
    }

    /**
     * Ghi nhận kết quả giữ kho của 1 đơn trong Saga (cơ chế chốt chặn / barrier):
     * - Nếu đơn này thất bại -> chuyển toàn bộ Saga sang COMPENSATING và trả về compensate = true.
     * - Nếu thành công -> đánh dấu đơn đã giữ kho; chỉ khi TẤT CẢ đơn đều xong mới chuyển STOCK_RESERVED (continueSaga = true).
     */
    @Transactional
    public StockDecision recordStockResult(String orderId, boolean success, String failureCode) {
        CheckoutSagaOrder sagaOrder = sagaOrderRepository.findByOrderId(orderId).orElse(null);
        if (sagaOrder == null) {
            return StockDecision.ignored();
        }
        CheckoutSaga saga = requireSaga(sagaOrder.getSagaId());
        if (isTerminal(saga.getState())) {
            return StockDecision.ignored();
        }
        if (saga.getState() == CheckoutSagaState.STOCK_RESERVED) {
            return new StockDecision(saga.getSagaId(), true, false);
        }
        if (saga.getState() != CheckoutSagaState.STOCK_PENDING
                && saga.getState() != CheckoutSagaState.ORDERS_CREATED
                && saga.getState() != CheckoutSagaState.STARTED) {
            return StockDecision.ignored();
        }
        if (!success) {
            fail(saga, failureCode, "Stock reservation failed for order " + orderId);
            return new StockDecision(saga.getSagaId(), false, true);
        }
        if (!sagaOrder.isStockReserved()) {
            sagaOrder.setStockReserved(true);
            sagaOrderRepository.save(sagaOrder);
        }
        List<CheckoutSagaOrder> sagaOrders = sagaOrderRepository.findAllBySagaId(saga.getSagaId());
        if (sagaOrders.stream().allMatch(CheckoutSagaOrder::isStockReserved)) {
            saga.setStockReserved(true);
            saga.setState(CheckoutSagaState.STOCK_RESERVED);
            saga.setUpdatedAt(Instant.now());
            sagaRepository.save(saga);
            return new StockDecision(saga.getSagaId(), true, false);
        }
        saga.setUpdatedAt(Instant.now());
        sagaRepository.save(saga);
        return new StockDecision(saga.getSagaId(), false, false);
    }

    @Transactional
    public void markVoucherReserved(String sagaId, String orderId) {
        CheckoutSagaOrder sagaOrder = sagaOrderRepository
                .findByOrderId(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Checkout saga order not found"));
        if (!sagaId.equals(sagaOrder.getSagaId())) {
            throw new IllegalArgumentException("Order does not belong to checkout saga");
        }
        sagaOrder.setVoucherReserved(true);
        sagaOrderRepository.save(sagaOrder);
    }

    @Transactional
    public void completeVoucherPhase(String sagaId) {
        CheckoutSaga saga = requireSaga(sagaId);
        saga.setVoucherReserved(true);
        saga.setState(CheckoutSagaState.VOUCHER_RESERVED);
        saga.setUpdatedAt(Instant.now());
        sagaRepository.save(saga);
    }

    @Transactional
    public void markPaymentCreated(String sagaId, String orderId, PaymentResponse payment, String paymentUrl) {
        CheckoutSagaOrder sagaOrder = sagaOrderRepository
                .findByOrderId(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Checkout saga order not found"));
        if (!sagaId.equals(sagaOrder.getSagaId())) {
            throw new IllegalArgumentException("Order does not belong to checkout saga");
        }
        Order order = requireOrder(orderId);
        order.setPaymentId(payment.getPaymentId());
        order.setPaymentUrl(paymentUrl);
        order.setPaymentMethod(payment.getPaymentMethod());
        order.setPaymentStatus(payment.getPaymentStatus());
        order.setPaymentCompletedAt(payment.getPaidAt());
        order.setPaymentTransactionId(payment.getGatewayTransactionId());
        orderRepository.save(order);

        sagaOrder.setPaymentCreated(true);
        sagaOrderRepository.save(sagaOrder);
        CheckoutSaga saga = requireSaga(sagaId);
        if (sagaOrderRepository.findAllBySagaId(sagaId).stream().allMatch(CheckoutSagaOrder::isPaymentCreated)) {
            saga.setPaymentCreated(true);
            saga.setState(CheckoutSagaState.PAYMENT_PENDING);
            saga.setUpdatedAt(Instant.now());
            sagaRepository.save(saga);
        }
    }

    /**
     * Đánh dấu 1 đơn đã hoàn tất thanh toán online; nếu tất cả đơn trong Saga đều đã trả tiền thì chốt Saga CONFIRMED.
     */
    @Transactional
    public void markPaymentCompleted(String orderId) {
        CheckoutSagaOrder sagaOrder = sagaOrderRepository.findByOrderId(orderId).orElse(null);
        if (sagaOrder == null) {
            return;
        }
        sagaOrder.setPaymentCompleted(true);
        sagaOrderRepository.save(sagaOrder);
        CheckoutSaga saga = requireSaga(sagaOrder.getSagaId());
        if (sagaOrderRepository.findAllBySagaId(saga.getSagaId()).stream()
                .allMatch(CheckoutSagaOrder::isPaymentCompleted)) {
            saga.setState(CheckoutSagaState.CONFIRMED);
            saga.setUpdatedAt(Instant.now());
            sagaRepository.save(saga);
        }
    }

    @Transactional
    public Optional<String> failForOrder(String orderId, String code, String error) {
        CheckoutSagaOrder sagaOrder = sagaOrderRepository.findByOrderId(orderId).orElse(null);
        if (sagaOrder == null) {
            return Optional.empty();
        }
        fail(requireSaga(sagaOrder.getSagaId()), code, error);
        return Optional.of(sagaOrder.getSagaId());
    }

    @Transactional
    public void markConfirmed(String sagaId) {
        CheckoutSaga saga = requireSaga(sagaId);
        saga.setState(CheckoutSagaState.CONFIRMED);
        saga.setUpdatedAt(Instant.now());
        sagaRepository.save(saga);
    }

    @Transactional
    public void markCompensated(String sagaId) {
        CheckoutSaga saga = requireSaga(sagaId);
        saga.setState(CheckoutSagaState.COMPENSATED);
        saga.setUpdatedAt(Instant.now());
        sagaRepository.save(saga);
    }

    @Transactional
    public void fail(String sagaId, String code, String error) {
        fail(requireSaga(sagaId), code, error);
    }

    /**
     * Đưa Saga sang trạng thái lỗi/bồi hoàn: nếu có đơn đã thu tiền (PAID) thì chuyển MANUAL_REVIEW để xử lý tay,
     * ngược lại chuyển COMPENSATING và đánh dấu các đơn PENDING/CREATED thành REJECTED.
     */
    private void fail(CheckoutSaga saga, String code, String error) {
        if (isTerminal(saga.getState())) {
            return;
        }
        boolean paymentAlreadyCollected = sagaOrderRepository.findAllBySagaId(saga.getSagaId()).stream()
                .map(CheckoutSagaOrder::getOrderId)
                .map(orderRepository::findById)
                .flatMap(Optional::stream)
                .anyMatch(order -> order.getPaymentStatus() == PaymentStatus.PAID);
        if (paymentAlreadyCollected) {
            saga.setState(CheckoutSagaState.MANUAL_REVIEW);
        } else {
            saga.setState(CheckoutSagaState.COMPENSATING);
            sagaOrderRepository.findAllBySagaId(saga.getSagaId()).forEach(sagaOrder -> orderRepository
                    .findById(sagaOrder.getOrderId())
                    .ifPresent(order -> {
                        if (order.getStatus() == OrderStatus.PENDING || order.getStatus() == OrderStatus.CREATED) {
                            order.setStatus(OrderStatus.REJECTED);
                            order.setPaymentStatus(PaymentStatus.FAILED);
                            orderRepository.save(order);
                        }
                    }));
        }
        saga.setFailureCode(code);
        saga.setLastError(abbreviate(error));
        saga.setUpdatedAt(Instant.now());
        sagaRepository.save(saga);
    }

    @Transactional
    public void markManualReview(String sagaId, String error) {
        CheckoutSaga saga = requireSaga(sagaId);
        saga.setState(CheckoutSagaState.MANUAL_REVIEW);
        saga.setLastError(abbreviate(error));
        saga.setUpdatedAt(Instant.now());
        sagaRepository.save(saga);
    }

    public List<CheckoutSaga> findTimedOut(CheckoutSagaState state, Instant before) {
        return sagaRepository.findTimedOut(List.of(state), before);
    }

    private boolean isTerminal(CheckoutSagaState state) {
        return state == CheckoutSagaState.CONFIRMED
                || state == CheckoutSagaState.COMPENSATED
                || state == CheckoutSagaState.FAILED
                || state == CheckoutSagaState.MANUAL_REVIEW;
    }

    private String abbreviate(String value) {
        return value == null ? null : value.substring(0, Math.min(value.length(), 2000));
    }

    public record StockDecision(String sagaId, boolean continueSaga, boolean compensate) {
        public boolean handled() {
            return sagaId != null;
        }

        static StockDecision ignored() {
            return new StockDecision(null, false, false);
        }
    }
}
