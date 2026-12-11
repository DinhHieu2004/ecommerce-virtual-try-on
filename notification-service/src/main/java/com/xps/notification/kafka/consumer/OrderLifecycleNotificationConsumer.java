package com.xps.notification.kafka.consumer;

import java.time.Instant;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.xps.notification.entity.NotificationDelivery;
import com.xps.notification.entity.NotificationDeliveryStatus;
import com.xps.notification.kafka.dto.OrderLifecycleEvent;
import com.xps.notification.repository.NotificationDeliveryRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class OrderLifecycleNotificationConsumer {
    private static final String EMAIL_CHANNEL = "EMAIL";

    private final NotificationDeliveryRepository repository;

    /**
     * Lắng nghe các sự kiện vòng đời đơn hàng (ORDER_CONFIRMED, ORDER_SHIPPING, ORDER_REJECTED...)
     * để tạo hàng đợi gửi email thông báo cho người mua.
     */
    @KafkaListener(
            topics = "${app.kafka.topic.order-lifecycle}",
            groupId = "${app.kafka.consumer.order-notification-group}",
            containerFactory = "orderLifecycleKafkaListenerContainerFactory")
    public void consume(OrderLifecycleEvent event) {
        validate(event);

        NotificationContent content = template(event);
        Instant now = Instant.now();
        boolean recipientMissing =
                event.recipientEmail() == null || event.recipientEmail().isBlank();

        NotificationDelivery delivery = NotificationDelivery.builder()
                .eventId(event.eventId())
                .eventType(event.eventType())
                .aggregateId(event.orderId())
                .channel(EMAIL_CHANNEL)
                .recipient(recipientMissing ? null : event.recipientEmail().trim())
                .subject(content.subject())
                .body(content.body())
                .status(recipientMissing ? NotificationDeliveryStatus.DEAD : NotificationDeliveryStatus.PENDING)
                .attempts(0)
                .nextAttemptAt(recipientMissing ? null : now)
                .lastError(recipientMissing ? "Order lifecycle event does not contain recipientEmail" : null)
                .createdAt(now)
                .updatedAt(now)
                .build();

        try {
            repository.insert(delivery);
            if (recipientMissing) {
                log.warn("Cannot deliver event {} because recipientEmail is missing", event.eventId());
            }
        } catch (DuplicateKeyException duplicate) {
            log.debug("Notification delivery for event {} already exists", event.eventId());
        }
    }

    private void validate(OrderLifecycleEvent event) {
        if (event == null
                || event.eventId() == null
                || event.eventId().isBlank()
                || event.eventType() == null
                || event.eventType().isBlank()
                || event.orderId() == null
                || event.orderId().isBlank()) {
            throw new IllegalArgumentException("Invalid order lifecycle event");
        }
    }

    private NotificationContent template(OrderLifecycleEvent event) {
        return switch (event.eventType()) {
            case "ORDER_CONFIRMED" -> new NotificationContent(
                    "Đơn hàng đã được xác nhận", "Đơn hàng " + event.orderId() + " đã được xác nhận.");
            case "ORDER_SHIPPING" -> new NotificationContent(
                    "Đơn hàng đang được giao", "Đơn hàng " + event.orderId() + " đang được giao.");
            case "ORDER_COMPLETED" -> new NotificationContent(
                    "Giao hàng thành công", "Đơn hàng " + event.orderId() + " đã hoàn tất.");
            case "ORDER_CANCELLED", "ORDER_REJECTED" -> new NotificationContent(
                    "Đơn hàng không thể tiếp tục", "Đơn hàng " + event.orderId() + " đã bị hủy hoặc từ chối.");
            case "ORDER_REFUNDED" -> new NotificationContent(
                    "Hoàn tiền thành công", "Đơn hàng " + event.orderId() + " đã được hoàn tiền.");
            default -> throw new IllegalArgumentException("Unsupported lifecycle event " + event.eventType());
        };
    }

    private record NotificationContent(String subject, String body) {}
}
