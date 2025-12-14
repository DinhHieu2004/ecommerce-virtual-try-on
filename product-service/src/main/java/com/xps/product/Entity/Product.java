package com.xps.product.Entity;

import java.time.LocalDate;
import java.time.OffsetDateTime;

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

    OffsetDateTime createdAt;
    OffsetDateTime updatedAt;

    @PrePersist
    public void onCreate() {
        createdAt = OffsetDateTime.now();
        updatedAt = OffsetDateTime.now();
    }

    @PreUpdate
    public void onUpdate() {
        updatedAt = OffsetDateTime.now();
    }
}
