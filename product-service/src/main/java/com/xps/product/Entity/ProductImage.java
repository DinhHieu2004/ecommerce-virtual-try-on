package com.xps.product.Entity;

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
@Table(name = "product_images")
public class ProductImage {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String imageId;

    @ManyToOne
    @JoinColumn(name = "product_id")
    Product product;

    String imageUrl;

    @Enumerated(EnumType.STRING)
    ImageType imageType;

    Integer displayOrder;
    String aspectRatio;
}
