package com.xps.product.entity;

import java.time.Instant;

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
@Table(
        name = "product_creation_task_execution",
        uniqueConstraints = @UniqueConstraint(columnNames = {"product_id", "task_type"}))
public class ProductCreationTaskExecution {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @Column(name = "product_id", nullable = false)
    String productId;

    @Column(name = "task_type", nullable = false)
    String taskType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    ProductCreationTaskStatus status;

    @Column(nullable = false)
    int attempts;

    @Column(length = 2000)
    String lastError;

    @Column(nullable = false)
    Instant updatedAt;

    Instant completedAt;

    @Version
    long version;
}
