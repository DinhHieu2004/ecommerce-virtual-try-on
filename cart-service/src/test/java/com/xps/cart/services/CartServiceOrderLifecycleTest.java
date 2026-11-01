package com.xps.cart.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.xps.cart.entity.Cart;
import com.xps.cart.entity.CartItem;
import com.xps.cart.entity.CartStatus;
import com.xps.cart.kafka.dto.OrderLifecycleEvent;
import com.xps.cart.mapper.CartMapper;
import com.xps.cart.redis.cache.CartRedisCacheService;
import com.xps.cart.repositories.CartRepository;
import com.xps.cart.repositories.ProcessedEventRepository;

@ExtendWith(MockitoExtension.class)
class CartServiceOrderLifecycleTest {
    @Mock
    private CartRepository cartRepository;

    @Mock
    private CartMapper cartMapper;

    @Mock
    private CartRedisCacheService cartRedisCacheService;

    @Mock
    private ProcessedEventRepository processedEventRepository;

    private CartService cartService;

    @BeforeEach
    void setUp() {
        cartService = new CartService(cartRepository, cartMapper, cartRedisCacheService, processedEventRepository);
    }

    @Test
    void duplicateEventDoesNotChangeCartAgain() {
        OrderLifecycleEvent event = event(2);
        when(processedEventRepository.insertIfAbsent(event.eventId(), event.eventType()))
                .thenReturn(0);

        cartService.removePurchasedItems(event);

        verifyNoInteractions(cartRepository, cartRedisCacheService);
    }

    @Test
    void confirmedEventSubtractsPurchasedQuantityAndRefreshesCache() {
        OrderLifecycleEvent event = event(2);
        Cart cart = cartWithItem(5);
        when(processedEventRepository.insertIfAbsent(event.eventId(), event.eventType()))
                .thenReturn(1);
        when(cartRepository.findByUserIdAndStatusForUpdate("user-1", CartStatus.ACTIVE))
                .thenReturn(Optional.of(cart));

        cartService.removePurchasedItems(event);

        assertThat(cart.getItems())
                .singleElement()
                .extracting(CartItem::getQuantity)
                .isEqualTo(3);
        verify(cartRepository).save(cart);
        @SuppressWarnings("unchecked")
        ArgumentCaptor<Map<String, String>> cacheCaptor = ArgumentCaptor.forClass(Map.class);
        verify(cartRedisCacheService).replaceCart(eq("user-1"), cacheCaptor.capture());
        assertThat(cacheCaptor.getValue()).containsEntry("product-1:variant-1", "3");
    }

    @Test
    void confirmedEventRemovesExhaustedItemAndDeletesEmptyCache() {
        OrderLifecycleEvent event = event(2);
        Cart cart = cartWithItem(2);
        when(processedEventRepository.insertIfAbsent(event.eventId(), event.eventType()))
                .thenReturn(1);
        when(cartRepository.findByUserIdAndStatusForUpdate("user-1", CartStatus.ACTIVE))
                .thenReturn(Optional.of(cart));

        cartService.removePurchasedItems(event);

        assertThat(cart.getItems()).isEmpty();
        verify(cartRepository).save(cart);
        verify(cartRedisCacheService).deleteCart("user-1");
        verify(cartRedisCacheService, never()).replaceCart(eq("user-1"), org.mockito.ArgumentMatchers.anyMap());
    }

    @Test
    void missingActiveCartStillCommitsInboxWithoutCreatingCart() {
        OrderLifecycleEvent event = event(2);
        when(processedEventRepository.insertIfAbsent(event.eventId(), event.eventType()))
                .thenReturn(1);
        when(cartRepository.findByUserIdAndStatusForUpdate("user-1", CartStatus.ACTIVE))
                .thenReturn(Optional.empty());

        cartService.removePurchasedItems(event);

        verify(cartRepository, never()).save(org.mockito.ArgumentMatchers.any(Cart.class));
        verifyNoInteractions(cartRedisCacheService);
    }

    private Cart cartWithItem(int quantity) {
        Cart cart = Cart.builder()
                .cartId("cart-1")
                .userId("user-1")
                .status(CartStatus.ACTIVE)
                .items(new ArrayList<>())
                .build();
        cart.getItems()
                .add(CartItem.builder()
                        .cartItemId("item-1")
                        .cart(cart)
                        .productId("product-1")
                        .variantId("variant-1")
                        .itemKey("product-1:variant-1")
                        .quantity(quantity)
                        .build());
        return cart;
    }

    private OrderLifecycleEvent event(int quantity) {
        return new OrderLifecycleEvent(
                "event-1",
                "ORDER_CONFIRMED",
                1,
                "order-1",
                "checkout-1",
                "user-1",
                "shop-1",
                "buyer@example.com",
                "CONFIRMED",
                BigDecimal.TEN,
                List.of(new OrderLifecycleEvent.PurchasedItem("product-1", "variant-1", quantity)),
                Instant.now());
    }
}
