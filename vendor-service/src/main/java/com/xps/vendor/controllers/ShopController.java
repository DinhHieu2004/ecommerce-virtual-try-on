package com.xps.vendor.controllers;

import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.xps.vendor.dto.ApiResponse;
import com.xps.vendor.dto.requests.AdminShopStatusUpdateRequest;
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

    @GetMapping("/shops/featured")
    ApiResponse<List<ShopResponse>> getFeaturedShops(@RequestParam(value = "limit", defaultValue = "6") int limit) {
        return ApiResponse.<List<ShopResponse>>builder()
                .result(shopService.getFeaturedShops(limit))
                .build();
    }

    @GetMapping("/shops/by-owner-ids")
    ApiResponse<List<ShopResponse>> getShopsByOwnerIds(@RequestParam("ownerIds") List<String> ownerIds) {
        return ApiResponse.<List<ShopResponse>>builder()
                .result(shopService.getShopsByOwnerIds(ownerIds))
                .build();
    }

    @GetMapping("/shops/{shopId}")
    ApiResponse<ShopResponse> getShopById(@org.springframework.web.bind.annotation.PathVariable String shopId) {
        return ApiResponse.<ShopResponse>builder()
                .result(shopService.getShopById(shopId))
                .build();
    }

    @PostMapping("/create-shop")
    ApiResponse<ShopResponse> createShop(@RequestBody ShopRequest request) {
        return ApiResponse.<ShopResponse>builder()
                .result(shopService.createShop(request))
                .build();
    }

    @PutMapping("/my-shop")
    ApiResponse<ShopResponse> updateMyShop(@RequestBody ShopRequest request) {
        return ApiResponse.<ShopResponse>builder()
                .result(shopService.updateMyShop(request))
                .build();
    }

    @PutMapping("/my-shop/avatar")
    ApiResponse<ShopResponse> updateAvatar(@RequestParam("file") MultipartFile file) {
        return ApiResponse.<ShopResponse>builder()
                .result(shopService.updateAvatar(file))
                .build();
    }

    @DeleteMapping("/my-shop")
    ApiResponse<Void> deleteMyShop() {
        shopService.deleteMyShop();
        return ApiResponse.<Void>builder().message("shop deleted").build();
    }

    @GetMapping("/admin/shops")
    ApiResponse<List<ShopResponse>> getAdminShops() {
        return ApiResponse.<List<ShopResponse>>builder()
                .result(shopService.getAdminShops())
                .build();
    }

    @PatchMapping("/admin/shops/{shopId}/status")
    ApiResponse<ShopResponse> updateAdminShopStatus(
            @PathVariable String shopId, @RequestBody AdminShopStatusUpdateRequest request) {
        return ApiResponse.<ShopResponse>builder()
                .result(shopService.updateAdminShopStatus(shopId, request.getStatus()))
                .build();
    }
}
