package com.xps.cart.services;

import java.util.ArrayList;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import com.xps.cart.dto.request.CartItemAddRequest;
import com.xps.cart.dto.request.CartItemRemoveRequest;
import com.xps.cart.dto.request.CartItemUpdateRequest;
import com.xps.cart.dto.response.CartResponse;
import com.xps.cart.entity.Cart;
import com.xps.cart.entity.CartItem;
import com.xps.cart.entity.CartStatus;
import com.xps.cart.exception.AppException;
import com.xps.cart.exception.ErrorCode;
import com.xps.cart.kafka.dto.OrderLifecycleEvent;
import com.xps.cart.mapper.CartMapper;
import com.xps.cart.redis.cache.CartRedisCacheService;
import com.xps.cart.repositories.CartRepository;
import com.xps.cart.repositories.ProcessedEventRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@FieldDefaults(makeFinal = true, level = AccessLevel.PRIVATE)
@RequiredArgsConstructor
@Slf4j
public class CartService {
    CartRepository cartRepository;
    CartMapper cartMapper;
    CartRedisCacheService cartRedisCacheService;
    ProcessedEventRepository processedEventRepository;

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public void removePurchasedItems(OrderLifecycleEvent event) {
        if (processedEventRepository.insertIfAbsent(event.eventId(), event.eventType()) == 0) {
            return;
        }

        Cart cart = cartRepository
                .findByUserIdAndStatusForUpdate(event.userId(), CartStatus.ACTIVE)
                .orElse(null);
        if (cart == null) return;

        for (OrderLifecycleEvent.PurchasedItem purchased : event.items()) {
            String itemKey = getItemKey(purchased.productId(), purchased.variantId());
            CartItem item = findItem(cart, itemKey);
            if (item == null) continue;

            int remaining = item.getQuantity() - purchased.quantity();
            if (remaining <= 0) {
                cart.getItems().remove(item);
            } else {
                item.setQuantity(remaining);
            }
        }

        cartRepository.save(cart);
        refreshCacheAfterCommit(cart);
    }

    @Transactional
    public CartResponse getCartForCurrentUser() {
        String userId = getCurrentUserId();
        CartResponse cachedCart = getCachedCart(userId);
        if (cachedCart != null) {
            return cachedCart;
        }
        Cart cart = getOrCreateCartFromDb(userId);
        cart.getItems().size();
        refreshCacheAfterCommit(cart);
        return cartMapper.toCartResponse(cart);
    }

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public void addItemToCart(CartItemAddRequest request) {
        if (request == null || request.getQuantity() == null || request.getQuantity() <= 0) {
            throw new AppException(ErrorCode.QUANTITY_INVALID);
        }

        Cart cart = getOrCreateCartFromDb(getCurrentUserId());
        String itemKey = getItemKey(request.getProductId(), request.getVariantId());
        CartItem item = findItem(cart, itemKey);
        if (item == null) {
            cart.getItems()
                    .add(CartItem.builder()
                            .cart(cart)
                            .productId(request.getProductId())
                            .variantId(request.getVariantId())
                            .itemKey(itemKey)
                            .quantity(request.getQuantity())
                            .build());
        } else {
            try {
                item.setQuantity(Math.addExact(item.getQuantity(), request.getQuantity()));
            } catch (ArithmeticException exception) {
                throw new AppException(ErrorCode.QUANTITY_INVALID);
            }
        }
        cartRepository.save(cart);
        refreshCacheAfterCommit(cart);
    }

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public void updateQuantity(CartItemUpdateRequest request) {
        if (request == null || request.getNewQuantity() == null) {
            throw new AppException(ErrorCode.QUANTITY_INVALID);
        }
        Cart cart = getOrCreateCartFromDb(getCurrentUserId());
        String itemKey = getItemKey(request.getProductId(), request.getVariantId());
        CartItem item = findItem(cart, itemKey);

        if (request.getNewQuantity() <= 0) {
            if (item != null) cart.getItems().remove(item);
        } else if (item == null) {
            cart.getItems()
                    .add(CartItem.builder()
                            .cart(cart)
                            .productId(request.getProductId())
                            .variantId(request.getVariantId())
                            .itemKey(itemKey)
                            .quantity(request.getNewQuantity())
                            .build());
        } else {
            item.setQuantity(request.getNewQuantity());
        }
        cartRepository.save(cart);
        refreshCacheAfterCommit(cart);
    }

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public void removeItem(CartItemRemoveRequest request) {
        Cart cart = getOrCreateCartFromDb(getCurrentUserId());
        CartItem item = findItem(cart, getItemKey(request.getProductId(), request.getVariantId()));
        if (item != null) {
            cart.getItems().remove(item);
            cartRepository.save(cart);
        }
        refreshCacheAfterCommit(cart);
    }

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public void clearCart() {
        String userId = getCurrentUserId();
        Cart cart = getOrCreateCartFromDb(userId);
        cart.getItems().clear();
        cartRepository.save(cart);
        afterCommit(() -> safeDeleteCache(userId));
    }

    private Cart getOrCreateCartFromDb(String userId) {
        return cartRepository
                .findByUserIdAndStatusForUpdate(userId, CartStatus.ACTIVE)
                .orElseGet(() -> cartRepository.save(Cart.builder()
                        .userId(userId)
                        .status(CartStatus.ACTIVE)
                        .items(new ArrayList<>())
                        .build()));
    }

    private CartItem findItem(Cart cart, String itemKey) {
        return cart.getItems().stream()
                .filter(item -> itemKey.equals(
                        item.getItemKey() != null
                                ? item.getItemKey()
                                : getItemKey(item.getProductId(), item.getVariantId())))
                .findFirst()
                .orElse(null);
    }

    private void refreshCacheAfterCommit(Cart cart) {
        CartResponse response = cartMapper.toCartResponse(cart);
        afterCommit(() -> {
            try {
                cartRedisCacheService.replaceCart(cart.getUserId(), response);
            } catch (RuntimeException exception) {
                log.warn("Cart cache refresh failed for user {}", cart.getUserId(), exception);
            }
        });
    }

    private CartResponse getCachedCart(String userId) {
        try {
            return cartRedisCacheService.getCart(userId);
        } catch (RuntimeException exception) {
            log.warn("Cart cache read failed for user {}; falling back to database", userId, exception);
            return null;
        }
    }

    private void safeDeleteCache(String userId) {
        try {
            cartRedisCacheService.deleteCart(userId);
        } catch (RuntimeException exception) {
            log.warn("Cart cache eviction failed for user {}", userId, exception);
        }
    }

    private void afterCommit(Runnable action) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            action.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                action.run();
            }
        });
    }

    private String getItemKey(String productId, String variantId) {
        return variantId == null || variantId.isBlank() ? productId : productId + ":" + variantId;
    }

    private String getCurrentUserId() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }
}
