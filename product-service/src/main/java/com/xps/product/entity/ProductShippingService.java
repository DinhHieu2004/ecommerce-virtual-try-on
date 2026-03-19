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
@Table(name = "product_shipping_services")
public class ProductShippingService {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String serviceLinkId;

    @ManyToOne
    @JoinColumn(name = "product_id")
    Product product;

    @ManyToOne
    @JoinColumn(name = "provider_id")
    ShippingProvider provider;

    Boolean isEnabled;
}
