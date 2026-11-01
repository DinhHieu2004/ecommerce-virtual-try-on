package com.xps.product.kafka.producer;

import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.xps.product.entity.Product;
import com.xps.product.event.ProductSearchIndexRequestedEvent;
import com.xps.product.repository.ProductRepository;

@ExtendWith(MockitoExtension.class)
class ProductSearchIndexEventListenerTest {
    @Mock
    ProductRepository productRepository;

    @Mock
    ProductSearchEventProducer productSearchEventProducer;

    @InjectMocks
    ProductSearchIndexEventListener listener;

    @Test
    void publishesSearchEventAfterCompletedProductCanBeLoaded() {
        Product product = Product.builder()
                .productId("product-1")
                .shopId("shop-1")
                .productName("Product")
                .description("Description")
                .build();
        when(productRepository.findById("product-1")).thenReturn(Optional.of(product));

        listener.publishCreatedProduct(new ProductSearchIndexRequestedEvent("product-1"));

        verify(productSearchEventProducer)
                .publishCreated(argThat(event -> "product-1".equals(event.getProductId())
                        && "shop-1".equals(event.getShopId())
                        && "Product".equals(event.getName())));
    }
}
