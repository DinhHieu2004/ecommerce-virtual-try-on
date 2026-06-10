package com.xps.product.controller;

import java.io.IOException;
import java.util.List;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.product.dto.ApiResponse;
import com.xps.product.dto.request.CategoryRequest;
import com.xps.product.dto.response.CategoryResponse;
import com.xps.product.service.CategoryService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequestMapping("/categories")
@Slf4j
public class CategoryController {
    CategoryService categoryService;
    ObjectMapper objectMapper;

    @GetMapping
    ApiResponse<List<CategoryResponse>> getAll() {
        return ApiResponse.<List<CategoryResponse>>builder()
                .result(categoryService.getAll())
                .build();
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<CategoryResponse> createCategory(
            @RequestPart("category") String categoryJson,
            @RequestPart(value = "image", required = false) MultipartFile image)
            throws IOException {

        log.info("categoryJson: {}", categoryJson);

        CategoryRequest categoryRequest = objectMapper.readValue(categoryJson, CategoryRequest.class);

        return ApiResponse.<CategoryResponse>builder()
                .result(categoryService.createCategory(categoryRequest, image))
                .message("Category created successfully")
                .build();
    }
}
