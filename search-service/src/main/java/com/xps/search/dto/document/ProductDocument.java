package com.xps.search.dto.document;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Map;

import org.springframework.data.annotation.Id;
import org.springframework.data.elasticsearch.annotations.DateFormat;
import org.springframework.data.elasticsearch.annotations.Document;
import org.springframework.data.elasticsearch.annotations.Field;
import org.springframework.data.elasticsearch.annotations.FieldType;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Document(indexName = "products")
public class ProductDocument {
    @Id
    String productId;

    @Field(type = FieldType.Keyword)
    String shopId;

    @Field(type = FieldType.Keyword)
    String ownerId;

    @Field(type = FieldType.Text)
    String name;

    @Field(type = FieldType.Text)
    String description;

    @Field(type = FieldType.Text)
    String category;

    @Field(type = FieldType.Keyword)
    String brand;

    @Field(type = FieldType.Keyword)
    String location;

    @Field(type = FieldType.Keyword)
    String imageUrl;

    @Field(type = FieldType.Double)
    BigDecimal priceFrom;

    @Field(type = FieldType.Double)
    BigDecimal originalPriceFrom;

    @Field(type = FieldType.Boolean)
    Boolean onPromotion;

    @Field(type = FieldType.Keyword)
    String promotionType;

    @Field(type = FieldType.Integer)
    Integer ratingCount;

    @Field(type = FieldType.Double)
    BigDecimal ratingAverage;

    @Field(type = FieldType.Object)
    Map<String, Object> attributes;

    @Field(type = FieldType.Date, format = DateFormat.date_time)
    Instant updatedAt;
}
