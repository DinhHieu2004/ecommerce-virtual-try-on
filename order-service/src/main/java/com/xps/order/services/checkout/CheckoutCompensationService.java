package com.xps.order.services.checkout;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import com.xps.order.clients.PaymentClient;
import com.xps.order.clients.ProductClient;
import com.xps.order.clients.PromotionClient;
import com.xps.order.dto.requests.StockReservationRequest;
import com.xps.order.entity.CheckoutCompensationStatus;
import com.xps.order.entity.CheckoutCompensationTask;
import com.xps.order.entity.CheckoutCompensationType;
import com.xps.order.entity.CheckoutSagaOrder;
import com.xps.order.entity.Order;
import com.xps.order.entity.OrderStatus;
import com.xps.order.entity.PaymentStatus;
import com.xps.order.mappers.StockReservationMapper;
import com.xps.order.repositories.CheckoutCompensationTaskRepository;
import com.xps.order.repositories.CheckoutSagaOrderRepository;
import com.xps.order.repositories.OrderRepository;

import feign.FeignException;
import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
public class CheckoutCompensationService {
    private static final int MAX_ATTEMPTS = 10;

    private final CheckoutCompensationTaskRepository taskRepository;
    private final OrderRepository orderRepository;
    private final ProductClient productClient;
    private final PromotionClient promotionClient;
    private final PaymentClient paymentClient;
    private final StockReservationMapper stockReservationMapper;
    private final CheckoutSagaOrderRepository sagaOrderRepository;
    private final TransactionTemplate transactionTemplate;

    public CheckoutCompensationService(
            CheckoutCompensationTaskRepository taskRepository,
            OrderRepository orderRepository,
            ProductClient productClient,
            PromotionClient promotionClient,
            PaymentClient paymentClient,
            StockReservationMapper stockReservationMapper,
            CheckoutSagaOrderRepository sagaOrderRepository,
            PlatformTransactionManager transactionManager) {
        this.taskRepository = taskRepository;
        this.orderRepository = orderRepository;
        this.productClient = productClient;
        this.promotionClient = promotionClient;
        this.paymentClient = paymentClient;
        this.stockReservationMapper = stockReservationMapper;
        this.sagaOrderRepository = sagaOrderRepository;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    public void enqueueForCheckout(List<String> orderIds) {
        transactionTemplate.executeWithoutResult(status -> {
            Instant now = Instant.now();
            for (String orderId : orderIds) {
                Order order = orderRepository.findById(orderId).orElse(null);
                if (order == null) {
                    continue;
                }
                if (order.getStatus() != OrderStatus.COMPLETED && order.getStatus() != OrderStatus.REFUNDED) {
                    order.setStatus(OrderStatus.REJECTED);
                    order.setPaymentStatus(PaymentStatus.FAILED);
                    orderRepository.save(order);
                }
                for (CheckoutCompensationType type : CheckoutCompensationType.values()) {
                    if (taskRepository.findByOrderIdAndType(orderId, type).isEmpty()) {
                        taskRepository.save(CheckoutCompensationTask.builder()
                                .orderId(orderId)
                                .sagaId(null)
                                .type(type)
                                .status(CheckoutCompensationStatus.PENDING)
                                .attempts(0)
                                .nextAttemptAt(now)
                                .createdAt(now)
                                .updatedAt(now)
                                .build());
                    }
                }
            }
        });
    }

    /**
     * Tạo các tác vụ bồi hoàn (Compensation) cho từng đơn thuộc Saga dựa trên những bước đã thực hiện:
     * hủy thanh toán (CANCEL_PAYMENT), thu hồi voucher (REVOKE_VOUCHER) và nhả tồn kho (RELEASE_STOCK).
     */
    public void enqueueForSaga(String sagaId) {
        transactionTemplate.executeWithoutResult(status -> {
            Instant now = Instant.now();
            for (CheckoutSagaOrder sagaOrder : sagaOrderRepository.findAllBySagaId(sagaId)) {
                if (sagaOrder.isPaymentCreated()) {
                    enqueue(sagaId, sagaOrder.getOrderId(), CheckoutCompensationType.CANCEL_PAYMENT, now);
                }
                if (sagaOrder.isVoucherReserved()) {
                    enqueue(sagaId, sagaOrder.getOrderId(), CheckoutCompensationType.REVOKE_VOUCHER, now);
                }
                if (sagaOrder.isStockReserved()) {
                    enqueue(sagaId, sagaOrder.getOrderId(), CheckoutCompensationType.RELEASE_STOCK, now);
                }
            }
        });
    }

    private void enqueue(String sagaId, String orderId, CheckoutCompensationType type, Instant now) {
        if (taskRepository.findBySagaIdAndOrderIdAndType(sagaId, orderId, type).isPresent()) {
            return;
        }
        taskRepository.save(CheckoutCompensationTask.builder()
                .sagaId(sagaId)
                .orderId(orderId)
                .type(type)
                .status(CheckoutCompensationStatus.PENDING)
                .attempts(0)
                .nextAttemptAt(now)
                .createdAt(now)
                .updatedAt(now)
                .build());
    }

    /**
     * Job chạy định kỳ mỗi 5 giây: lấy các task bồi hoàn đến hạn và gọi sang service tương ứng để hoàn tác.
     */
    @Scheduled(fixedDelayString = "${app.checkout.compensation-delay-ms:5000}")
    public void processDueTasks() {
        List<String> claimedIds = claimDueTasks();
        claimedIds.forEach(this::processOne);
    }

    @Scheduled(cron = "${app.retention.compensation-cleanup-cron:0 0 4 * * *}")
    @Transactional
    public void deleteCompletedTasks() {
        long deleted = taskRepository.deleteByStatusAndCompletedAtBefore(
                CheckoutCompensationStatus.COMPLETED, Instant.now().minus(Duration.ofDays(30)));
        if (deleted > 0) {
            log.info("Deleted {} completed checkout compensation tasks", deleted);
        }
    }

    private List<String> claimDueTasks() {
        List<String> claimed = transactionTemplate.execute(status -> {
            Instant now = Instant.now();
            List<CheckoutCompensationTask> tasks =
                    taskRepository.findDueForUpdate(now, now.minus(Duration.ofMinutes(2)), PageRequest.of(0, 20));
            List<String> ids = new ArrayList<>();
            tasks.forEach(task -> {
                task.setStatus(CheckoutCompensationStatus.PROCESSING);
                task.setLockedAt(now);
                task.setUpdatedAt(now);
                taskRepository.save(task);
                ids.add(task.getId());
            });
            return ids;
        });
        return claimed == null ? List.of() : claimed;
    }

    private void processOne(String taskId) {
        CheckoutCompensationTask task = taskRepository.findById(taskId).orElse(null);
        if (task == null || task.getStatus() != CheckoutCompensationStatus.PROCESSING) {
            return;
        }
        try {
            execute(task);
            transactionTemplate.executeWithoutResult(
                    status -> taskRepository.findById(taskId).ifPresent(current -> {
                        current.setStatus(CheckoutCompensationStatus.COMPLETED);
                        current.setCompletedAt(Instant.now());
                        current.setLockedAt(null);
                        current.setLastError(null);
                        current.setUpdatedAt(Instant.now());
                        taskRepository.save(current);
                    }));
        } catch (Exception exception) {
            log.warn("Checkout compensation {} failed", taskId, exception);
            transactionTemplate.executeWithoutResult(
                    status -> taskRepository.findById(taskId).ifPresent(current -> {
                        int attempts = current.getAttempts() + 1;
                        current.setAttempts(attempts);
                        current.setStatus(
                                attempts >= MAX_ATTEMPTS
                                        ? CheckoutCompensationStatus.DEAD
                                        : CheckoutCompensationStatus.PENDING);
                        current.setNextAttemptAt(Instant.now().plus(backoff(attempts)));
                        current.setLockedAt(null);
                        current.setLastError(abbreviate(exception.getMessage()));
                        current.setUpdatedAt(Instant.now());
                        taskRepository.save(current);
                    }));
        }
    }

    private void execute(CheckoutCompensationTask task) {
        switch (task.getType()) {
            case RELEASE_STOCK -> {
                Order order = orderRepository
                        .findByOrderIdWithItems(task.getOrderId())
                        .orElse(null);
                if (order == null) {
                    return;
                }
                StockReservationRequest request =
                        stockReservationMapper.toRequest(order.getOrderId(), order.getItems());
                var response = productClient.releaseStock(request);
                if (response == null || response.getCode() != 1000 || !Boolean.TRUE.equals(response.getResult())) {
                    throw new IllegalStateException("Stock release was not acknowledged");
                }
            }
            case REVOKE_VOUCHER -> {
                var response = promotionClient.revokeVoucherUsage(task.getOrderId());
                if (response == null || response.getCode() != 1000) {
                    throw new IllegalStateException("Voucher revocation was not acknowledged");
                }
            }
            case CANCEL_PAYMENT -> {
                try {
                    var response = paymentClient.cancelOrderPayment(task.getOrderId());
                    if (response == null || response.getCode() != 1000) {
                        throw new IllegalStateException("Payment cancellation was not acknowledged");
                    }
                } catch (FeignException.NotFound ignored) {
                    // A payment may not have been created before checkout failed.
                }
            }
        }
    }

    private Duration backoff(int attempts) {
        long seconds = Math.min(3600L, 5L * (1L << Math.min(attempts - 1, 9)));
        return Duration.ofSeconds(seconds);
    }

    private String abbreviate(String message) {
        if (message == null) {
            return "Unknown compensation failure";
        }
        return message.length() <= 2000 ? message : message.substring(0, 2000);
    }
}
