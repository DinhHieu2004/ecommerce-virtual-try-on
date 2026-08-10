package com.xps.product.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.xps.product.entity.Product;
import com.xps.product.entity.ProductVariant;
import com.xps.product.entity.StockReservationItem;
import com.xps.product.entity.StockReservationStatus;
import com.xps.product.exception.AppException;
import com.xps.product.kafka.dto.OrderEvent;
import com.xps.product.repository.ProductVariantRepository;
import com.xps.product.repository.StockReservationItemRepository;

@ExtendWith(MockitoExtension.class)
class StockReservationServiceTest {

    @Mock
    ProductVariantRepository variantRepository;

    @Mock
    StockReservationItemRepository reservationRepository;

    @InjectMocks
    StockReservationService stockReservationService;

    @Test
    void checkoutDetailsIncludeAuthoritativeVariantPrice() {
        Product product = Product.builder()
                .productId("product-1")
                .shopId("shop-1")
                .productName("Product one")
                .build();
        ProductVariant variant = ProductVariant.builder()
                .variantId("variant-1")
                .product(product)
                .sku("SKU-1")
                .price(new BigDecimal("199000.00"))
                .isActive(true)
                .build();
        when(variantRepository.findAllById(List.of("variant-1"))).thenReturn(List.of(variant));

        var details = stockReservationService.getCheckoutDetails(List.of("variant-1"));

        assertEquals(1, details.size());
        assertEquals(new BigDecimal("199000.00"), details.getFirst().getPrice());
        assertEquals("product-1", details.getFirst().getProductId());
        assertEquals("shop-1", details.getFirst().getShopId());
    }

    @Test
    void reserveRejectsNonPositiveQuantityBeforeAccessingStock() {
        List<OrderEvent.Item> items = List.of(new OrderEvent.Item("product-1", "variant-1", -1));

        assertThrows(AppException.class, () -> stockReservationService.reserve("order-1", items));

        verify(variantRepository, never()).findByIdWithLock(any());
        verify(reservationRepository, never()).saveAll(any());
    }

    @Test
    @SuppressWarnings({"rawtypes", "unchecked"})
    void reserveAggregatesDuplicateVariantsAndPersistsOneReservation() {
        Product product = Product.builder().productId("product-1").build();
        ProductVariant variant = ProductVariant.builder()
                .variantId("variant-1")
                .product(product)
                .stockQuantity(10)
                .build();
        when(variantRepository.findByIdWithLock("variant-1")).thenReturn(Optional.of(variant));
        when(reservationRepository.findAllByReservationIdForUpdate("order-1")).thenReturn(List.of());

        stockReservationService.reserve(
                "order-1",
                List.of(
                        new OrderEvent.Item("product-1", "variant-1", 2),
                        new OrderEvent.Item("product-1", "variant-1", 3)));

        assertEquals(5, variant.getStockQuantity());
        ArgumentCaptor<List> captor = ArgumentCaptor.forClass(List.class);
        verify(reservationRepository).saveAll(captor.capture());
        List<StockReservationItem> saved = captor.getValue();
        assertEquals(1, saved.size());
        assertEquals(5, saved.getFirst().getQuantity());
        assertEquals(StockReservationStatus.RESERVED, saved.getFirst().getStatus());
    }

    @Test
    void repeatingTheSameReservationDoesNotDecrementStockAgain() {
        ProductVariant variant =
                ProductVariant.builder().variantId("variant-1").stockQuantity(7).build();
        StockReservationItem existing = StockReservationItem.builder()
                .reservationId("order-1")
                .variantId("variant-1")
                .quantity(3)
                .status(StockReservationStatus.RESERVED)
                .build();
        when(variantRepository.findByIdWithLock("variant-1")).thenReturn(Optional.of(variant));
        when(reservationRepository.findAllByReservationIdForUpdate("order-1")).thenReturn(List.of(existing));

        stockReservationService.reserve("order-1", List.of(new OrderEvent.Item("product-1", "variant-1", 3)));

        assertEquals(7, variant.getStockQuantity());
        verify(variantRepository, never()).saveAll(any());
        verify(reservationRepository, never()).saveAll(any());
    }

    @Test
    void repeatingReleaseDoesNotIncreaseStockAgain() {
        when(reservationRepository.findAllByReservationIdForUpdate("order-1"))
                .thenReturn(List.of(StockReservationItem.builder()
                        .reservationId("order-1")
                        .variantId("variant-1")
                        .quantity(3)
                        .status(StockReservationStatus.RELEASED)
                        .build()));

        stockReservationService.release("order-1");

        verify(variantRepository, never()).findByIdWithLock(any());
        verify(variantRepository, never()).saveAll(any());
    }
}
