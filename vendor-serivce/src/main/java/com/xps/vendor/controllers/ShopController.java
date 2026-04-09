package com.xps.vendor.controllers;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.xps.vendor.dto.ApiResponse;
import com.xps.vendor.dto.requests.ShopRequest;
import com.xps.vendor.dto.responses.ShopResponse;
import com.xps.vendor.services.ShopService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ShopController {
    ShopService shopService;

    @GetMapping("/my-shop")
    ApiResponse<ShopResponse> getMyShop() {
        return ApiResponse.<ShopResponse>builder()
                .result(shopService.getMyShop())
                .build();
    }

    @PostMapping("/create")
    ApiResponse<ShopResponse> createShop(@RequestBody ShopRequest request) {
        return ApiResponse.<ShopResponse>builder()
                .result(shopService.createShop(request))
                .build();
    }
}
