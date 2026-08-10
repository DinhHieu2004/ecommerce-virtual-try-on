package com.xps.product.entity;

import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class ProductVariantTest {

    @Test
    void builderDefaultsNewVariantToActive() {
        ProductVariant variant = ProductVariant.builder().build();

        assertTrue(variant.getIsActive());
    }

    @Test
    void prePersistRepairsNullActiveFlag() {
        ProductVariant variant = ProductVariant.builder().isActive(null).build();

        variant.onCreate();

        assertTrue(variant.getIsActive());
    }
}
