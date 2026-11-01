package com.xps.cart.redis.cache;

import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Map;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.HashOperations;
import org.springframework.data.redis.core.RedisTemplate;

@ExtendWith(MockitoExtension.class)
class CartRedisCacheServiceTest {
    @Mock
    private RedisTemplate<String, Object> redisTemplate;

    @Mock
    private HashOperations<String, Object, Object> hashOperations;

    private CartRedisCacheService cacheService;

    @BeforeEach
    void setUp() {
        cacheService = new CartRedisCacheService(redisTemplate);
    }

    @Test
    void replaceCartDeletesStaleHashBeforeWritingSnapshot() {
        Map<String, String> snapshot = Map.of("product-2:variant-2", "3");
        when(redisTemplate.opsForHash()).thenReturn(hashOperations);

        cacheService.replaceCart("user-1", snapshot);

        InOrder order = inOrder(redisTemplate, hashOperations);
        order.verify(redisTemplate).delete("cart:user-1");
        order.verify(redisTemplate).opsForHash();
        order.verify(hashOperations).putAll("cart:user-1", snapshot);
        order.verify(redisTemplate).expire("cart:user-1", 24, TimeUnit.HOURS);
    }

    @Test
    void replaceCartWithEmptySnapshotOnlyDeletesExistingHash() {
        cacheService.replaceCart("user-1", Map.of());

        verify(redisTemplate).delete("cart:user-1");
        verify(redisTemplate, never()).opsForHash();
    }
}
