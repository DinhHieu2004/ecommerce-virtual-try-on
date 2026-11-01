package com.xps.product.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import com.xps.product.entity.Product;
import com.xps.product.entity.ProductProgress;
import com.xps.product.entity.ProductStatus;
import com.xps.product.event.ProductSearchIndexRequestedEvent;
import com.xps.product.repository.ProductProgressRepository;
import com.xps.product.repository.ProductRepository;

@ExtendWith(MockitoExtension.class)
class ProductProgressServiceTest {
    @Mock
    ProductProgressRepository progressRepository;

    @Mock
    ProductRepository productRepository;

    @Mock
    ApplicationEventPublisher eventPublisher;

    @InjectMocks
    ProductProgressService service;

    @Test
    void completesProductAfterLastStepWhileHoldingProgressLock() {
        ProductProgress progress = ProductProgress.builder()
                .productId("product-1")
                .attributesDone(true)
                .imagesDone(true)
                .shippingDone(true)
                .variantsDone(false)
                .build();
        Product product = Product.builder()
                .productId("product-1")
                .status(ProductStatus.creating)
                .build();
        when(progressRepository.findByProductIdForUpdate("product-1")).thenReturn(Optional.of(progress));
        when(productRepository.findById("product-1")).thenReturn(Optional.of(product));

        service.markVariantsDone("product-1");

        assertThat(progress.isVariantsDone()).isTrue();
        assertThat(product.getStatus()).isEqualTo(ProductStatus.unused);
        verify(progressRepository).findByProductIdForUpdate("product-1");
        verify(eventPublisher).publishEvent(new ProductSearchIndexRequestedEvent("product-1"));
    }

    @Test
    void doesNotRepublishSearchEventWhenProductWasAlreadyFinalized() {
        ProductProgress progress = ProductProgress.builder()
                .productId("product-1")
                .attributesDone(true)
                .imagesDone(true)
                .shippingDone(true)
                .variantsDone(true)
                .build();
        Product product = Product.builder()
                .productId("product-1")
                .status(ProductStatus.unused)
                .build();
        when(progressRepository.findByProductIdForUpdate("product-1")).thenReturn(Optional.of(progress));
        when(productRepository.findById("product-1")).thenReturn(Optional.of(product));

        assertThat(service.finalizeIfComplete("product-1")).isTrue();

        verify(eventPublisher, never()).publishEvent(new ProductSearchIndexRequestedEvent("product-1"));
    }
}
