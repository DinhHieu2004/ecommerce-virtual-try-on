package com.xps.attributeservice.services;

import com.xps.attributeservice.Mappers.CartMapper;
import com.xps.attributeservice.dto.request.CartItemAddRequest;
import com.xps.attributeservice.dto.request.CartItemRemoveRequest;
import com.xps.attributeservice.dto.request.CartItemUpdateRequest;
import com.xps.attributeservice.dto.response.CartResponse;
import com.xps.attributeservice.entity.Cart;
import com.xps.attributeservice.entity.CartItem;
import com.xps.attributeservice.entity.CartStatus;
import com.xps.attributeservice.exception.AppException;
import com.xps.attributeservice.exception.ErrorCode;
import com.xps.attributeservice.repositories.CartRepository;
import com.xps.attributeservice.services.syncs.CartSyncWorker;
import jakarta.transaction.Transactional;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@Service
@FieldDefaults(makeFinal = true, level = AccessLevel.PRIVATE)
@RequiredArgsConstructor
public class CartService {
    CartRepository cartRepository;
    CartSyncWorker cartSyncWorker;
    CartMapper cartMapper;
    RedisTemplate<String, Object> redisTemplate;

    static String CART_KEY_PREFIX = "cart:";
    static long TTL_HOURS = 24;

    @Transactional
    public CartResponse getCartForCurrentUser() {
        String userId = getCurrentUserId();
        String cacheKey = CART_KEY_PREFIX + userId;

        Map<Object, Object> cachedItems = redisTemplate.opsForHash().entries(cacheKey);

        if (!cachedItems.isEmpty()) {
            redisTemplate.expire(cacheKey, TTL_HOURS, TimeUnit.HOURS);

            // try to load cart from DB so we can preserve cartId, status and cartItem metadata
            var opt = cartRepository.findByUserIdAndStatus(userId, CartStatus.ACTIVE);
            if (opt.isEmpty()) {
                // fallback: pick most recent cart for the user if exists
                opt = cartRepository.findTopByUserIdOrderByCreatedAtDesc(userId);
            }

            if (opt.isPresent()) {
                Cart cart = opt.get();
                // ensure items are initialized
                if (cart.getItems() != null) cart.getItems().size();

                // map existing items by key (productId[:variantId])
                Map<String, CartItem> existing = new HashMap<>();
                cart.getItems().forEach(i -> existing.put(getItemKey(i.getProductId(), i.getVariantId()), i));

                // merge cached quantities: override existing quantities or add new items
                for (Map.Entry<Object, Object> entry : cachedItems.entrySet()) {
                    String key = entry.getKey().toString();
                    int qty = Integer.parseInt(entry.getValue().toString());
                    if (existing.containsKey(key)) {
                        existing.get(key).setQuantity(qty);
                    } else {
                        String[] parts = key.split(":");
                        CartItem newItem = CartItem.builder()
                                .productId(parts[0])
                                .variantId(parts.length > 1 ? parts[1] : null)
                                .quantity(qty)
                                .cart(cart)
                                .build();
                        cart.getItems().add(newItem);
                    }
                }

                // persist merged cart so DB generates cartItemId, createdAt, updatedAt for new/updated items
                cart = cartRepository.save(cart);

                // ensure persisted items are loaded
                if (cart.getItems() != null) cart.getItems().size();

                return cartMapper.toCartResponse(cart);
            }

            // if no DB cart exists, build a temp cart from cache and set a default status
            return buildResponseFromCache(userId, cachedItems);
        }
        Cart cart = getOrCreateCartFromDb(userId);
        syncDbToCache(cart);
        return cartMapper.toCartResponse(cart);
    }

    public void addItemToCart(CartItemAddRequest request) {
        if (request.getQuantity() <= 0) throw new AppException(ErrorCode.QUANTITY_INVALID);

        String userId = getCurrentUserId();
        String itemKey = getItemKey(request.getProductId(), request.getVariantId());

        redisTemplate.opsForHash().increment(CART_KEY_PREFIX + userId, itemKey, request.getQuantity());
        redisTemplate.expire(CART_KEY_PREFIX + userId, TTL_HOURS, TimeUnit.HOURS);

        cartSyncWorker.syncItemToDb(
                userId, request.getProductId(), request.getVariantId(), request.getQuantity(), "ADD");
    }

    public void updateQuantity(CartItemUpdateRequest request) {
        if (request.getNewQuantity() <= 0) {
            removeItem(new CartItemRemoveRequest(request.getProductId(), request.getVariantId()));
            return;
        }

        String userId = getCurrentUserId();
        String itemKey = getItemKey(request.getProductId(), request.getVariantId());

        redisTemplate.opsForHash().put(CART_KEY_PREFIX + userId, itemKey, String.valueOf(request.getNewQuantity()));

        cartSyncWorker.syncItemToDb(
                userId, request.getProductId(), request.getVariantId(), request.getNewQuantity(), "SET");
    }

    public void removeItem(CartItemRemoveRequest request) {
        String userId = getCurrentUserId();
        String itemKey = getItemKey(request.getProductId(), request.getVariantId());

        redisTemplate.opsForHash().delete(CART_KEY_PREFIX + userId, itemKey);

        cartSyncWorker.syncItemToDb(userId, request.getProductId(), request.getVariantId(), 0, "REMOVE");
    }

    @Transactional
    public void clearCart() {
        String userId = getCurrentUserId();
        redisTemplate.delete(CART_KEY_PREFIX + userId);

        Cart cart = getOrCreateCartFromDb(userId);
        cart.getItems().clear();
        cartRepository.save(cart);
    }

    private Cart getOrCreateCartFromDb(String userId) {
        return cartRepository
                .findByUserIdAndStatus(userId, CartStatus.ACTIVE)
                .orElseGet(() -> cartRepository.save(Cart.builder()
                        .userId(userId)
                        .status(CartStatus.ACTIVE)
                        .items(new ArrayList<>())
                        .build()));
    }

    private void syncDbToCache(Cart cart) {
        String key = CART_KEY_PREFIX + cart.getUserId();
        Map<String, String> data = new HashMap<>();
        cart.getItems()
                .forEach(
                        i -> data.put(getItemKey(i.getProductId(), i.getVariantId()), String.valueOf(i.getQuantity())));
        if (!data.isEmpty()) {
            redisTemplate.opsForHash().putAll(key, data);
            redisTemplate.expire(key, TTL_HOURS, TimeUnit.HOURS);
        }
    }

    private String getItemKey(String pId, String vId) {
        return (vId == null || vId.isEmpty()) ? pId : pId + ":" + vId;
    }

    private CartResponse buildResponseFromCache(String userId, Map<Object, Object> cachedItems) {
        Cart tempCart = Cart.builder()
                .userId(userId)
                .items(new ArrayList<>())
                .status(CartStatus.ACTIVE)
                .build();
        cachedItems.forEach((k, v) -> {
            String[] parts = k.toString().split(":");
            CartItem item = CartItem.builder()
                    .productId(parts[0])
                    .variantId(parts.length > 1 ? parts[1] : null)
                    .quantity(Integer.parseInt(v.toString()))
                    .cart(tempCart)
                    .build();
            tempCart.getItems().add(item);
        });

        // persist temp cart so DB generates ids and timestamps
        Cart saved = cartRepository.save(tempCart);
        if (saved.getItems() != null) saved.getItems().size();

        // sync persisted items to cache (ensure cache has up-to-date quantities)
        syncDbToCache(saved);

        return cartMapper.toCartResponse(saved);
    }

    private String getCurrentUserId() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }
}
