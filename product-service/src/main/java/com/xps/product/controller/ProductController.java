package com.xps.product.controller;

import com.xps.product.dto.ApiResponse;
import com.xps.product.dto.request.ProductCreateRequest;
import com.xps.product.dto.response.PageResponse;
import com.xps.product.dto.response.ProductResponse;
import com.xps.product.service.ProductService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequestMapping("/products")
public class ProductController {
    ProductService productService;

    @PostMapping
    public ApiResponse<ProductResponse> create(
            @RequestPart("product") ProductCreateRequest productRequest,
            @RequestPart("files") MultipartFile[] files) {

        return ApiResponse.<ProductResponse>builder()
                .result(productService.createProduct(productRequest, files))
                .build();
    }
    @GetMapping
    ApiResponse<PageResponse<ProductResponse>> getProducts(
            @RequestParam(value = "page", required = false, defaultValue = "1") int page,
            @RequestParam(value = "size", required = false, defaultValue = "10") int size
    ){
        return ApiResponse.<PageResponse<ProductResponse>>builder()
                .result(productService.getProducts(page, size))
                .build();
    }

}
