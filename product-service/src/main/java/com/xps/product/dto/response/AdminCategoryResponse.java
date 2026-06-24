package com.xps.product.dto.response;

import java.util.ArrayList;
import java.util.List;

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
public class AdminCategoryResponse {
    String categoryId;
    String categoryName;
    String urlImage;
    String categoryPath;
    String tryOnType;
    Integer level;
    String parentId;
    List<AdminCategoryResponse> children = new ArrayList<>();
}
