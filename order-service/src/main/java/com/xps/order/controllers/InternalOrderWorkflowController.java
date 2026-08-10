package com.xps.order.controllers;

import java.time.Instant;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.xps.order.dto.ApiResponse;
import com.xps.order.services.InternalApiKeyService;
import com.xps.order.services.OrderService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/internal/orders")
@RequiredArgsConstructor
public class InternalOrderWorkflowController {
    private final OrderService orderService;
    private final InternalApiKeyService internalApiKeyService;

    @PostMapping("/{orderId}/delivered")
    public ApiResponse<Void> markDelivered(
            @RequestHeader(name = "X-Internal-Api-Key", required = false) String internalApiKey,
            @PathVariable String orderId,
            @RequestBody(required = false) DeliveredRequest request) {
        internalApiKeyService.requireValid(internalApiKey);
        orderService.markOrderDelivered(orderId, request == null ? null : request.deliveredAt());
        return ApiResponse.<Void>builder().build();
    }

    public record DeliveredRequest(Instant deliveredAt) {}
}
