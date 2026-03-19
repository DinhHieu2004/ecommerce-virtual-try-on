package com.xps.product.entity;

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
@Table(name = "variant_options")
public class VariantOption {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String variantOptionId;

    @ManyToOne
    @JoinColumn(name = "variant_id")
    ProductVariant variant;

    @ManyToOne
    @JoinColumn(name = "option_id")
    ClassificationOption option;
}
