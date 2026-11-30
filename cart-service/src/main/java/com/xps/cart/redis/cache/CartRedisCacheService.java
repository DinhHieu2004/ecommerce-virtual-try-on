package com.xps.cart.redis.cache;

import java.util.concurrent.TimeUnit;

import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import com.xps.cart.dto.response.CartResponse;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class CartRedisCacheService {
    static final String CART_KEY_PREFIX = "cart:";
    static final long TTL_HOURS = 24;

    RedisTemplate<String, CartResponse> redisTemplate;

    public CartResponse getCart(String userId) {
        return redisTemplate.opsForValue().get(getCartKey(userId));
    }

    public void deleteCart(String userId) {
        redisTemplate.delete(getCartKey(userId));
    }

    public void replaceCart(String userId, CartResponse cart) {
        redisTemplate.opsForValue().set(getCartKey(userId), cart, TTL_HOURS, TimeUnit.HOURS);
    }

    private String getCartKey(String userId) {
        return CART_KEY_PREFIX + userId;
    }
}
