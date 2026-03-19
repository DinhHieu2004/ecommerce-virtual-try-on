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
@Table(name = "classification_options")
public class ClassificationOption {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String optionId;

    @ManyToOne
    @JoinColumn(name = "classification_id")
    ProductClassification classification;

    String optionName;
    String optionImage;
    Integer displayOrder;
}
