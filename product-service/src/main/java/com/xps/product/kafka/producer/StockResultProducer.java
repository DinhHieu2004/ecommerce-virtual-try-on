package com.xps.product.kafka.producer;

import java.util.concurrent.TimeUnit;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.xps.product.kafka.dto.StockResultEvent;

@Component
public class StockResultProducer {

    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final String stockResultTopic;

    public StockResultProducer(
            KafkaTemplate<String, Object> kafkaTemplate,
            @Value("${app.kafka.topic.stock-result}") String stockResultTopic) {
        this.kafkaTemplate = kafkaTemplate;
        this.stockResultTopic = stockResultTopic;
    }

    public void publishStockResult(StockResultEvent event) {
        try {
            kafkaTemplate.send(stockResultTopic, event.orderId(), event).get(10, TimeUnit.SECONDS);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Stock result publish interrupted", exception);
        } catch (Exception exception) {
            throw new IllegalStateException("Stock result publish failed", exception);
        }
    }
}
