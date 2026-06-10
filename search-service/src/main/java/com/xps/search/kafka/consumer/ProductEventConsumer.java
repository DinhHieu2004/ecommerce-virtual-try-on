package com.xps.search.kafka.consumer;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Component;

import com.xps.search.service.SearchIndexService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class ProductEventConsumer {
    private static final String PRODUCT_CREATED_TOPIC = "product-created-topic";
    private static final String PRODUCT_UPDATED_TOPIC = "product-updated-topic";
    private static final String PRODUCT_DELETED_TOPIC = "product-deleted-topic";
    private static final String SEARCH_GROUP_ID = "search-service-group";

    private final SearchIndexService searchIndexService;

    @KafkaListener(topics = PRODUCT_CREATED_TOPIC, groupId = SEARCH_GROUP_ID)
    public void consumeProductCreated(@Payload String payload) {
        searchIndexService.handleProductCreated(payload);
    }

    @KafkaListener(topics = PRODUCT_UPDATED_TOPIC, groupId = SEARCH_GROUP_ID)
    public void consumeProductUpdated(@Payload String payload) {
        searchIndexService.handleProductUpdated(payload);
    }

    @KafkaListener(topics = PRODUCT_DELETED_TOPIC, groupId = SEARCH_GROUP_ID)
    public void consumeProductDeleted(@Payload String payload) {
        searchIndexService.handleProductDeleted(payload);
    }
}
