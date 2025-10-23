package com.xps.product.Entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.MongoId;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Document(collection = "products")
public class Product {
    @MongoId
    String id;

    String name;
    String description;
    BigDecimal price;
    String SubCategoryId;
    List<Image> images;
    Instant createdAt;
    Instant updatedAt;
}
