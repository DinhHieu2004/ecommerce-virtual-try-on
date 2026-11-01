package com.xps.product.kafka.producer;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.xps.product.event.ProductSearchIndexRequestedEvent;
import com.xps.product.kafka.dto.ProductSearchEvent;
import com.xps.product.repository.ProductRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class ProductSearchIndexEventListener {
    private final ProductRepository productRepository;
    private final ProductSearchEventProducer productSearchEventProducer;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publishCreatedProduct(ProductSearchIndexRequestedEvent event) {
        productRepository
                .findById(event.productId())
                .ifPresentOrElse(
                        product -> productSearchEventProducer.publishCreated(ProductSearchEvent.builder()
                                .productId(product.getProductId())
                                .shopId(product.getShopId())
                                .name(product.getProductName())
                                .description(product.getDescription())
                                .build()),
                        () -> log.warn("Skip search indexing because product {} no longer exists", event.productId()));
    }
}
