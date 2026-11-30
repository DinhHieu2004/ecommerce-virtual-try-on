package com.xps.cart;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.OffsetDateTime;
import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import com.xps.cart.dto.response.CartItemResponse;
import com.xps.cart.dto.response.CartResponse;
import com.xps.cart.dto.response.CartStatusResponse;
import com.xps.cart.redis.cache.CartRedisCacheService;

@SpringBootTest
class CartSeriviceApplicationTests {

    private static final String CACHE_TEST_USER = "cache-integration-test-user";

    @Autowired
    CartRedisCacheService cartRedisCacheService;

    @Test
    void contextLoads() {}

    @Test
    void cartSnapshotRoundTripsThroughRedis() {
        CartResponse snapshot = CartResponse.builder()
                .cartId("cart-1")
                .userId(CACHE_TEST_USER)
                .status(CartStatusResponse.ACTIVE)
                .items(List.of(CartItemResponse.builder()
                        .cartItemId("item-1")
                        .productId("product-1")
                        .variantId("variant-1")
                        .quantity(2)
                        .createdAt(OffsetDateTime.parse("2026-01-01T00:00:00Z"))
                        .build()))
                .build();

        cartRedisCacheService.replaceCart(CACHE_TEST_USER, snapshot);

        assertThat(cartRedisCacheService.getCart(CACHE_TEST_USER))
                .usingRecursiveComparison()
                .isEqualTo(snapshot);
    }

    @AfterEach
    void cleanUpRedis() {
        cartRedisCacheService.deleteCart(CACHE_TEST_USER);
    }
}
