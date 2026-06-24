package com.xps.product.controller;

import java.util.List;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.xps.product.dto.ApiResponse;
import com.xps.product.dto.request.StockReservationRequest;
import com.xps.product.kafka.dto.OrderEvent;
import com.xps.product.service.ProductVariantService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequestMapping("/internal/stock")
@Slf4j
public class InternalStockController {

    ProductVariantService productVariantService;

    @PostMapping("/reserve")
    public ApiResponse<Boolean> reserveStock(@RequestBody StockReservationRequest request) {
        log.info("Internal reserve request items={}", request != null ? request.getItems() : null);
        productVariantService.reserveStock(toOrderItems(request.getItems()));
        return ApiResponse.<Boolean>builder().result(true).build();
    }

    @PostMapping("/release")
    public ApiResponse<Boolean> releaseStock(@RequestBody StockReservationRequest request) {
        log.info("Internal release request items={}", request != null ? request.getItems() : null);
        productVariantService.releaseStock(toOrderItems(request.getItems()));
        return ApiResponse.<Boolean>builder().result(true).build();
    }

    private List<OrderEvent.Item> toOrderItems(List<StockReservationRequest.Item> items) {
        return items == null
                ? List.of()
                : items.stream()
                        .map(item -> new OrderEvent.Item(item.getProductId(), item.getVariantId(), item.getQuantity()))
                        .toList();
    }
}
