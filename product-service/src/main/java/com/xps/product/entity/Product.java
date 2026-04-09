package com.xps.product.entity;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

import jakarta.persistence.*;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String productId;

    @Column(name = "shop_id", nullable = false)
    String shopId;

    @Column(name = "user_id", nullable = false)
    String userId;

    @ManyToOne
    @JoinColumn(name = "category_id")
    Category category;

    @ManyToOne
    @JoinColumn(name = "brand_id")
    Brand brand;

    String productName;
    String description;
    String gtin;

    String originCountry;
    String warrantyType;
    String warrantyPeriod;

    LocalDate manufacturingDate;

    @Enumerated(EnumType.STRING)
    ProductStatus status;

    Boolean isPreorder;
    Integer preorderDays;
    Integer ratingCount;
    Integer ratingTotal;

    @Column(precision = 3, scale = 2)
    BigDecimal ratingAverage;

    OffsetDateTime createdAt;
    OffsetDateTime updatedAt;

    @OneToMany(mappedBy = "product", fetch = FetchType.LAZY)
    @OrderBy("displayOrder ASC")
    List<ProductImage> images;

    @PrePersist
    public void onCreate() {
        ratingCount = ratingCount == null ? 0 : ratingCount;
        ratingTotal = ratingTotal == null ? 0 : ratingTotal;
        ratingAverage = ratingAverage == null ? BigDecimal.ZERO : ratingAverage;
        createdAt = OffsetDateTime.now();
        updatedAt = OffsetDateTime.now();
    }

    @PreUpdate
    public void onUpdate() {
        updatedAt = OffsetDateTime.now();
    }
}
