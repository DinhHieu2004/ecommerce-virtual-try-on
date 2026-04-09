package com.xps.product.entity;

import java.math.BigDecimal;
import java.time.Instant;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Entity
@Table(name = "variant_promotion_mirror")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class VariantPromotionMirror {
    @Id
    String promotionItemId;

    String promotionId;
    String productId;
    String variantId;
    String name;
    String description;
    String promotionType;
    String discountType;
    BigDecimal discountValue;
    BigDecimal originalPrice;
    BigDecimal promotionalPrice;
    Integer stockLimit;
    Integer soldQuantity;
    Integer availableStock;
    Integer perUserLimit;
    Instant startTime;
    Instant endTime;
    String status;
    Boolean active;
    Instant updatedAt;
}
