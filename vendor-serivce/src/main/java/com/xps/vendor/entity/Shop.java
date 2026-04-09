package com.xps.vendor.entity;

import java.time.LocalDateTime;

import jakarta.persistence.*;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Entity
@Table(name = "shops")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class Shop {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String shopId;

    @Column(name = "owner_id", nullable = false)
    String ownerId;

    @Column(nullable = false)
    String name;

    String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    ShopStatus status;

    @Column(name = "created_at", updatable = false)
    LocalDateTime createdAt;

    @Column(name = "updated_at")
    LocalDateTime updatedAt;
}
