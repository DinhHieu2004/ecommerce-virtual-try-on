package com.xps.product.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.xps.product.dto.ApiResponse;
import com.xps.product.dto.request.AdminCategoryRequest;
import com.xps.product.dto.response.AdminCategoryResponse;
import com.xps.product.service.CategoryService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/admin/categories")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AdminCategoryController {
    CategoryService categoryService;

    @GetMapping
    @PreAuthorize("hasAuthority('PRODUCT_VIEW')")
    public ApiResponse<List<AdminCategoryResponse>> getAll() {
        return ApiResponse.<List<AdminCategoryResponse>>builder()
                .result(categoryService.getAdminTree())
                .build();
    }

    @GetMapping("/{categoryId}")
    @PreAuthorize("hasAuthority('PRODUCT_VIEW')")
    public ApiResponse<AdminCategoryResponse> getOne(@PathVariable String categoryId) {
        return ApiResponse.<AdminCategoryResponse>builder()
                .result(categoryService.getAdminCategory(categoryId))
                .build();
    }

    @PostMapping
    @PreAuthorize("hasAuthority('PRODUCT_CREATE')")
    public ApiResponse<AdminCategoryResponse> create(@RequestBody @Valid AdminCategoryRequest request) {
        return ApiResponse.<AdminCategoryResponse>builder()
                .result(categoryService.createAdminCategory(request))
                .build();
    }

    @PutMapping("/{categoryId}")
    @PreAuthorize("hasAuthority('PRODUCT_UPDATE')")
    public ApiResponse<AdminCategoryResponse> update(
            @PathVariable String categoryId, @RequestBody @Valid AdminCategoryRequest request) {
        return ApiResponse.<AdminCategoryResponse>builder()
                .result(categoryService.updateAdminCategory(categoryId, request))
                .build();
    }

    @DeleteMapping("/{categoryId}")
    @PreAuthorize("hasAuthority('PRODUCT_DELETE')")
    public ApiResponse<Void> delete(@PathVariable String categoryId) {
        categoryService.deleteAdminCategory(categoryId);
        return ApiResponse.<Void>builder().build();
    }
}
