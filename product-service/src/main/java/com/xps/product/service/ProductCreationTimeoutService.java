package com.xps.product.service;

import java.time.Duration;
import java.time.OffsetDateTime;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import com.xps.product.entity.ProductStatus;
import com.xps.product.repository.ProductRepository;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
public class ProductCreationTimeoutService {

    private final ProductRepository productRepository;
    private final ProductCreationFailureService failureService;
    private final ProductProgressService progressService;
    private final Duration timeout;

    public ProductCreationTimeoutService(
            ProductRepository productRepository,
            ProductCreationFailureService failureService,
            ProductProgressService progressService,
            @Value("${app.product-creation.timeout:PT15M}") Duration timeout) {
        this.productRepository = productRepository;
        this.failureService = failureService;
        this.progressService = progressService;
        this.timeout = timeout;
    }

    @Scheduled(fixedDelayString = "${app.product-creation.timeout-check-delay-ms:60000}")
    public void failTimedOutCreations() {
        OffsetDateTime deadline = OffsetDateTime.now().minus(timeout);
        productRepository
                .findByStatusAndCreatedAtBefore(ProductStatus.creating, deadline)
                .forEach(product -> {
                    log.warn("Product creation timed out for product {}", product.getProductId());
                    if (!progressService.finalizeIfComplete(product.getProductId())) {
                        failureService.markFailed(product.getProductId());
                    }
                });
    }
}
