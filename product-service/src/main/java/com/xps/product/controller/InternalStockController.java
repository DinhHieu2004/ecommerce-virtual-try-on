package com.xps.product.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.xps.product.dto.ApiResponse;
import com.xps.product.dto.request.CheckoutVariantDetailsRequest;
import com.xps.product.dto.request.StockReservationRequest;
import com.xps.product.dto.response.CheckoutVariantDetailsResponse;
import com.xps.product.kafka.dto.OrderEvent;
import com.xps.product.service.InternalApiKeyService;
import com.xps.product.service.StockReservationService;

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

    StockReservationService stockReservationService;
    InternalApiKeyService internalApiKeyService;

    @PostMapping("/reserve")
    public ApiResponse<Boolean> reserveStock(
            @RequestHeader(name = "X-Internal-Api-Key", required = false) String internalApiKey,
            @Valid @RequestBody StockReservationRequest request) {
        internalApiKeyService.requireValid(internalApiKey);
        log.info("Internal reserve request items={}", request != null ? request.getItems() : null);
        stockReservationService.reserve(request.getReservationId(), toOrderItems(request.getItems()));
        return ApiResponse.<Boolean>builder().result(true).build();
    }

    @PostMapping("/release")
    public ApiResponse<Boolean> releaseStock(
            @RequestHeader(name = "X-Internal-Api-Key", required = false) String internalApiKey,
            @Valid @RequestBody StockReservationRequest request) {
        internalApiKeyService.requireValid(internalApiKey);
        log.info("Internal release request items={}", request != null ? request.getItems() : null);
        stockReservationService.release(request.getReservationId());
        return ApiResponse.<Boolean>builder().result(true).build();
    }

    @PostMapping("/checkout-details")
    public ApiResponse<List<CheckoutVariantDetailsResponse>> getCheckoutDetails(
            @RequestHeader(name = "X-Internal-Api-Key", required = false) String internalApiKey,
            @Valid @RequestBody CheckoutVariantDetailsRequest request) {
        internalApiKeyService.requireValid(internalApiKey);
        return ApiResponse.<List<CheckoutVariantDetailsResponse>>builder()
                .result(stockReservationService.getCheckoutDetails(request.getVariantIds()))
                .build();
    }

    private List<OrderEvent.Item> toOrderItems(List<StockReservationRequest.Item> items) {
        return items == null
                ? List.of()
                : items.stream()
                        .map(item -> new OrderEvent.Item(item.getProductId(), item.getVariantId(), item.getQuantity()))
                        .toList();
    }
}
