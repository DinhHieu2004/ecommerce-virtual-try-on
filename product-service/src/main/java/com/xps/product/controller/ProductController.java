package com.xps.product.controller;

import java.util.HashMap;
import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.product.dto.ApiResponse;
import com.xps.product.dto.request.ProductRequest;
import com.xps.product.dto.response.PageResponse;
import com.xps.product.dto.response.ProductDisplayResponse;
import com.xps.product.dto.response.ProductResponse;
import com.xps.product.dto.response.VirtualTryOnResponse;
import com.xps.product.service.ProductService;
import com.xps.product.service.VirtualTryOnService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequestMapping("/products")
@Slf4j
public class ProductController {
    ProductService productService;
    VirtualTryOnService virtualTryOnService;
    ObjectMapper objectMapper;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<ProductResponse> createProduct(
            @RequestPart("product") String productJson,
            @RequestPart(value = "productImages", required = false) MultipartFile[] productImages,
            @RequestParam MultiValueMap<String, MultipartFile> files)
            throws Exception {

        ProductRequest productRequest = objectMapper.readValue(productJson, ProductRequest.class);

        // Lọc variant images
        Map<String, MultipartFile> variantImages = new HashMap<>();
        for (String key : files.keySet()) {
            if (key.startsWith("variantImages[")) {
                String variantKey = key.substring(14, key.length() - 1);
                MultipartFile file = files.getFirst(key);
                if (file != null) {
                    variantImages.put(variantKey, file);
                }
            }
        }

        return ApiResponse.<ProductResponse>builder()
                .result(productService.createProduct(productRequest, productImages, variantImages))
                .message("Product created successfully")
                .build();
    }

    @GetMapping
    ApiResponse<PageResponse<ProductDisplayResponse>> getAllProducts(
            @RequestParam(value = "page", required = false, defaultValue = "1") int page,
            @RequestParam(value = "size", required = false, defaultValue = "10") int size) {
        return ApiResponse.<PageResponse<ProductDisplayResponse>>builder()
                .result(productService.getAllProduct(page, size))
                .build();
    }

    @GetMapping("/{id}")
    public ApiResponse<ProductResponse> getProductById(@PathVariable("id") String id) {
        return ApiResponse.<ProductResponse>builder()
                .result(productService.getDetailProduct(id))
                .build();
    }

    @PutMapping("/{id}")
    public ApiResponse<ProductResponse> updateProduct(
            @PathVariable("id") String id, @RequestBody ProductRequest productRequest) {
        return ApiResponse.<ProductResponse>builder()
                .result(productService.updateProduct(id, productRequest))
                .message("Product updated successfully")
                .build();
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<ProductResponse> updateProductMultipart(
            @PathVariable("id") String id,
            @RequestPart("product") String productJson,
            @RequestPart(value = "productImages", required = false) MultipartFile[] productImages,
            @RequestParam MultiValueMap<String, MultipartFile> files)
            throws Exception {

        ProductRequest productRequest = objectMapper.readValue(productJson, ProductRequest.class);

        Map<String, MultipartFile> variantImages = new HashMap<>();
        for (String key : files.keySet()) {
            if (key.startsWith("variantImages[")) {
                String variantKey = key.substring(14, key.length() - 1);
                MultipartFile file = files.getFirst(key);
                if (file != null) {
                    variantImages.put(variantKey, file);
                }
            }
        }

        return ApiResponse.<ProductResponse>builder()
                .result(productService.updateProduct(id, productRequest, productImages, variantImages))
                .message("Product updated successfully")
                .build();
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteProduct(@PathVariable("id") String id) {
        productService.deleteProduct(id);
        return ApiResponse.<Void>builder()
                .message("Product deleted successfully")
                .build();
    }

    @GetMapping("/shop/{shopId}")
    ApiResponse<PageResponse<ProductDisplayResponse>> getProductsByShopId(
            @PathVariable("shopId") String shopId,
            @RequestParam(value = "page", required = false, defaultValue = "1") int page,
            @RequestParam(value = "size", required = false, defaultValue = "10") int size) {
        return ApiResponse.<PageResponse<ProductDisplayResponse>>builder()
                .result(productService.getProductsByShopId(shopId, page, size))
                .build();
    }

    @PostMapping(value = "/try-on", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<byte[]> tryOn(
            @RequestPart("userImage") MultipartFile userImage,
            @RequestPart("productImage") MultipartFile productImage,
            @RequestPart("tryOnType") String tryOnType) {
        VirtualTryOnResponse response = virtualTryOnService.tryOn(userImage, productImage, tryOnType);
        return ResponseEntity.ok()
                .contentType(response.getMediaType())
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                .body(response.getImage());
    }
}
