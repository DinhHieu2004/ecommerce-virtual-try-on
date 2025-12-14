package com.xps.product.dto.response;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.*;

import com.xps.product.Entity.Category;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class CategoryResponse {

    String categoryId;
    String categoryName;
    String categoryPath;
    Integer level;
    Category parent;
    List<Category> children = new ArrayList<>();
}
