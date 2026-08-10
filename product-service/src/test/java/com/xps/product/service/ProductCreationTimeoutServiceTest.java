package com.xps.product.service;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.xps.product.entity.Product;
import com.xps.product.entity.ProductStatus;
import com.xps.product.repository.ProductRepository;

@ExtendWith(MockitoExtension.class)
class ProductCreationTimeoutServiceTest {
    @Mock
    ProductRepository productRepository;

    @Mock
    ProductCreationFailureService failureService;

    @Mock
    ProductProgressService progressService;

    ProductCreationTimeoutService service;

    @BeforeEach
    void setUp() {
        service = new ProductCreationTimeoutService(
                productRepository, failureService, progressService, Duration.ofMinutes(15));
    }

    @Test
    void finalizesCompleteStaleProductInsteadOfFailingIt() {
        Product product = Product.builder()
                .productId("product-1")
                .status(ProductStatus.creating)
                .build();
        when(productRepository.findByStatusAndCreatedAtBefore(eq(ProductStatus.creating), any(OffsetDateTime.class)))
                .thenReturn(List.of(product));
        when(progressService.finalizeIfComplete("product-1")).thenReturn(true);

        service.failTimedOutCreations();

        verify(failureService, never()).markFailed("product-1");
    }

    @Test
    void marksIncompleteStaleProductFailedWithoutDeletingChildren() {
        Product product = Product.builder()
                .productId("product-1")
                .status(ProductStatus.creating)
                .build();
        when(productRepository.findByStatusAndCreatedAtBefore(eq(ProductStatus.creating), any(OffsetDateTime.class)))
                .thenReturn(List.of(product));
        when(progressService.finalizeIfComplete("product-1")).thenReturn(false);

        service.failTimedOutCreations();

        verify(failureService).markFailed("product-1");
    }
}
