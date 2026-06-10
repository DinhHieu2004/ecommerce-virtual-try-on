package com.xps.identity.kafka.producer;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.xps.identity.kafka.dto.NotificationEvent;

@Component
public class NotificationProducer {

    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final String notificationDeliveryTopic;

    public NotificationProducer(
            KafkaTemplate<String, Object> kafkaTemplate,
            @Value("${app.kafka.topic.notification-delivery}") String notificationDeliveryTopic) {

        this.kafkaTemplate = kafkaTemplate;
        this.notificationDeliveryTopic = notificationDeliveryTopic;
    }

    public void send(NotificationEvent event) {
        kafkaTemplate.send(notificationDeliveryTopic, event);
    }
}
