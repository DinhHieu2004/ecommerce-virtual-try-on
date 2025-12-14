package com.xps.product.Entity;

import jakarta.persistence.*;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Entity
@Table(name = "product_classifications")
public class ProductClassification {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String classificationId;

    @ManyToOne
    @JoinColumn(name = "product_id")
    Product product;

    String classificationName;


    @Enumerated(EnumType.STRING)
    ClassificationLevel classificationLevel;

    @OneToMany(mappedBy = "classification", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ClassificationOption> options;
}
