package com.xps.search.dto.document;

import java.time.Instant;
import java.util.List;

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
@Document(indexName = "shops")
public class ShopDocument {
    @Id
    String shopId;

    @Field(type = FieldType.Text)
    String shopName;

    @Field(type = FieldType.Text)
    List<String> categories;

    @Field(type = FieldType.Text)
    List<String> keywords;

    @Field(type = FieldType.Text)
    List<String> topProducts;

    @Field(type = FieldType.Date, format = DateFormat.date_time)
    Instant updatedAt;
}
