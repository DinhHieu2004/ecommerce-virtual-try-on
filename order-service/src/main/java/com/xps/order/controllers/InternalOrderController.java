package com.xps.order.controllers;

import org.springframework.web.bind.annotation.*;

import com.xps.order.dto.ApiResponse;
import com.xps.order.dto.PurchaseCheckResponse;
import com.xps.order.services.OrderService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.MODULE, makeFinal = true)
public class InternalOrderController {

    OrderService orderService;

    @GetMapping("/internal/orders/purchases/check")
    ApiResponse<PurchaseCheckResponse> check(@RequestParam String userId, @RequestParam String productId) {
        return ApiResponse.<PurchaseCheckResponse>builder()
                .result(orderService.hasUserPurchasedProduct(userId, productId))
                .build();
    }

    @GetMapping("/internal/orders/purchases/check-item")
    ApiResponse<PurchaseCheckResponse> checkItem(@RequestParam String userId, @RequestParam String orderItemId) {
        return ApiResponse.<PurchaseCheckResponse>builder()
                .result(orderService.hasUserPurchasedOrderItem(userId, orderItemId))
                .build();
    }
}
