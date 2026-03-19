package com.xps.product.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.xps.product.dto.ApiResponse;
import com.xps.product.dto.request.OptionIdsRequest;
import com.xps.product.dto.response.VariantForCartAndOrderResponse;
import com.xps.product.service.ProductVariantService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequestMapping("/variant")
@Slf4j
public class VariantController {

    ProductVariantService productVariantService;

    @GetMapping
    ApiResponse<VariantForCartAndOrderResponse> getInfoVariant(@RequestBody OptionIdsRequest request) {
        return ApiResponse.<VariantForCartAndOrderResponse>builder()
                .result(productVariantService.getInfoVariant(request))
                .build();
    }
}
