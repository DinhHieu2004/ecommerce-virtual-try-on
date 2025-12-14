package com.xps.product.Entity;

import java.math.BigDecimal;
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
@Table(name = "product_shipping")
public class ProductShipping {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String shippingId;

    @OneToOne
    @JoinColumn(name = "product_id")
    Product product;

    BigDecimal packageLength;
    BigDecimal packageWidth;
    BigDecimal packageHeight;
    Integer packageWeight;

    private OffsetDateTime createdAt;

    @PrePersist
    public void onCreate() {
        createdAt = OffsetDateTime.now();
    }
}
