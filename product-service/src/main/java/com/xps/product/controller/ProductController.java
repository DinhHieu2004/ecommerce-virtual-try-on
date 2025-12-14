package com.xps.product.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.product.Entity.Product;
import com.xps.product.Entity.ProductVariant;
import com.xps.product.dto.ApiResponse;
import com.xps.product.dto.request.ProductRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;

import com.xps.product.service.ProductService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.web.multipart.MultipartFile;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequestMapping("/products")
@Slf4j
public class ProductController {
    ProductService productService;
    ObjectMapper objectMapper;


    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<Product> createProduct(
            @RequestPart("product") String productJson,
            @RequestPart(value = "productImages", required = false)
            MultipartFile[] productImages,
            @RequestParam MultiValueMap<String, MultipartFile> files
    ) throws Exception {

        ProductRequest productRequest =
                objectMapper.readValue(productJson, ProductRequest.class);

        // Lọc variant images
        Map<String, MultipartFile> variantImages = new HashMap<>();
        for (String key : files.keySet()) {
            if (key.startsWith("variantImages[")) {
                String variantKey = key.substring(14, key.length() - 1);
                List<MultipartFile> fileList = files.get(key);
                if (!fileList.isEmpty()) {
                    variantImages.put(variantKey, fileList.get(0));
                }
            }
        }


        return ApiResponse.<Product>builder()
                .result(productService.createProduct(productRequest, productImages, variantImages))
                .message("Product created successfully")
                .build();
    }

}
