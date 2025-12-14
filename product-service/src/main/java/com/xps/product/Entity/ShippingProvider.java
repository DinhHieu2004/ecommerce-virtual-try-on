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
@Table(name = "shipping_providers")
public class ShippingProvider {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String providerId;

    String providerName;

    @Enumerated(EnumType.STRING)
    ServiceType serviceType;
}
