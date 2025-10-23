package com.xps.product.controller;

import com.xps.product.dto.ApiResponse;
import com.xps.product.dto.request.ProductCreateRequest;
import com.xps.product.dto.request.SubCategoryCreateRequest;
import com.xps.product.dto.response.ProductResponse;
import com.xps.product.dto.response.SubCategoryResponse;
import com.xps.product.service.SubCategoryService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequestMapping("/sub-categories")
public class SubCategoryController {
    SubCategoryService subCategoryService;

    @GetMapping
    ApiResponse<List<SubCategoryResponse>> getAllSubCategories() {

        return ApiResponse.<List<SubCategoryResponse>>builder()
                .result(subCategoryService.getAllSubCategory())
                .build();
    }

    @PostMapping
    public ApiResponse<SubCategoryResponse> create(
            @RequestPart("subCategory") SubCategoryCreateRequest subCategoryRequest,
            @RequestPart("file") MultipartFile file) {

        return ApiResponse.<SubCategoryResponse>builder()
                .result(subCategoryService.createSubCategory(subCategoryRequest, file))
                .build();
    }
}
