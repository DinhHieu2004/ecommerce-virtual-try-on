package com.xps.product.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Entity
@Table(name = "product_progress")
public class ProductProgress {
    @Id
    String productId;

    boolean attributesDone;
    boolean imagesDone;
    boolean variantsDone;
    boolean shippingDone;

    public ProductProgress(String productId) {
        this.productId = productId;
    }
}
