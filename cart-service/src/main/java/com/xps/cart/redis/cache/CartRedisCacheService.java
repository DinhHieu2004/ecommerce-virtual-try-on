package com.xps.cart.redis.cache;

import java.util.Map;
import java.util.concurrent.TimeUnit;

import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class CartRedisCacheService {
    static final String CART_KEY_PREFIX = "cart:";
    static final long TTL_HOURS = 24;

    RedisTemplate<String, Object> redisTemplate;

    public Map<Object, Object> getCartItems(String userId) {
        return redisTemplate.opsForHash().entries(getCartKey(userId));
    }

    public void refreshTtl(String userId) {
        redisTemplate.expire(getCartKey(userId), TTL_HOURS, TimeUnit.HOURS);
    }

    public void incrementItemQuantity(String userId, String itemKey, long quantity) {
        redisTemplate.opsForHash().increment(getCartKey(userId), itemKey, quantity);
        refreshTtl(userId);
    }

    public void putItemQuantity(String userId, String itemKey, int quantity) {
        redisTemplate.opsForHash().put(getCartKey(userId), itemKey, String.valueOf(quantity));
        refreshTtl(userId);
    }

    public void removeItem(String userId, String itemKey) {
        redisTemplate.opsForHash().delete(getCartKey(userId), itemKey);
    }

    public void deleteCart(String userId) {
        redisTemplate.delete(getCartKey(userId));
    }

    public void replaceCart(String userId, Map<String, String> data) {
        String key = getCartKey(userId);
        redisTemplate.delete(key);
        if (!data.isEmpty()) {
            redisTemplate.opsForHash().putAll(key, data);
            redisTemplate.expire(key, TTL_HOURS, TimeUnit.HOURS);
        }
    }

    private String getCartKey(String userId) {
        return CART_KEY_PREFIX + userId;
    }
}
