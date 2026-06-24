package com.xps.product.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.xps.product.dto.ApiResponse;
import com.xps.product.dto.response.ShippingProviderResponse;
import com.xps.product.service.ShippingProviderService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequestMapping("/shipping-providers")
public class ShippingProviderController {

    ShippingProviderService shippingProviderService;

    @GetMapping
    public ApiResponse<List<ShippingProviderResponse>> getAll() {
        return ApiResponse.<List<ShippingProviderResponse>>builder()
                .result(shippingProviderService.getAllProviders())
                .build();
    }
}
