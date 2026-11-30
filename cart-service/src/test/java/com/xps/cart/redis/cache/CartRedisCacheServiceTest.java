package com.xps.cart.redis.cache;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ValueOperations;

import com.xps.cart.dto.response.CartResponse;

@ExtendWith(MockitoExtension.class)
class CartRedisCacheServiceTest {
    @Mock
    private RedisTemplate<String, CartResponse> redisTemplate;

    @Mock
    private ValueOperations<String, CartResponse> valueOperations;

    private CartRedisCacheService cacheService;

    @BeforeEach
    void setUp() {
        cacheService = new CartRedisCacheService(redisTemplate);
    }

    @Test
    void replaceCartWritesCompleteSnapshotWithTtl() {
        CartResponse snapshot =
                CartResponse.builder().cartId("cart-1").userId("user-1").build();
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);

        cacheService.replaceCart("user-1", snapshot);

        verify(valueOperations).set("cart:user-1", snapshot, 24, TimeUnit.HOURS);
    }

    @Test
    void getCartReturnsCachedSnapshot() {
        CartResponse cached = CartResponse.builder().cartId("cart-1").build();
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.get("cart:user-1")).thenReturn(cached);

        org.assertj.core.api.Assertions.assertThat(cacheService.getCart("user-1"))
                .isSameAs(cached);
    }
}
