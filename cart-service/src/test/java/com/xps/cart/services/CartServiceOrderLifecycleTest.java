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
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import com.xps.cart.dto.response.CartResponse;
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
        SecurityContextHolder.getContext()
                .setAuthentication(new UsernamePasswordAuthenticationToken("user-1", "password"));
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
        ArgumentCaptor<CartResponse> cacheCaptor = ArgumentCaptor.forClass(CartResponse.class);
        verify(cartRedisCacheService).replaceCart(eq("user-1"), cacheCaptor.capture());
        verify(cartMapper).toCartResponse(cart);
    }

    @Test
    void confirmedEventRemovesExhaustedItemAndDeletesEmptyCache() {
        OrderLifecycleEvent event = event(2);
        Cart cart = cartWithItem(2);
        when(cartMapper.toCartResponse(cart))
                .thenReturn(CartResponse.builder().items(List.of()).build());
        when(processedEventRepository.insertIfAbsent(event.eventId(), event.eventType()))
                .thenReturn(1);
        when(cartRepository.findByUserIdAndStatusForUpdate("user-1", CartStatus.ACTIVE))
                .thenReturn(Optional.of(cart));

        cartService.removePurchasedItems(event);

        assertThat(cart.getItems()).isEmpty();
        verify(cartRepository).save(cart);
        verify(cartRedisCacheService).replaceCart(eq("user-1"), org.mockito.ArgumentMatchers.any(CartResponse.class));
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

    @Test
    void getCartReturnsRedisSnapshotWithoutQueryingDatabase() {
        CartResponse cached =
                CartResponse.builder().cartId("cart-1").userId("user-1").build();
        when(cartRedisCacheService.getCart("user-1")).thenReturn(cached);

        assertThat(cartService.getCartForCurrentUser()).isSameAs(cached);

        verifyNoInteractions(cartRepository, cartMapper, processedEventRepository);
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
