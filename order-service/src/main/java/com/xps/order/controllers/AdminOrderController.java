package com.xps.order.controllers;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.xps.order.dto.ApiResponse;
import com.xps.order.dto.requests.OrderAdminStatusUpdateRequest;
import com.xps.order.dto.responses.AdminOrderSummaryResponse;
import com.xps.order.dto.responses.OrderResponse;
import com.xps.order.dto.responses.PageResponse;
import com.xps.order.services.OrderService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/admin/orders")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.MODULE, makeFinal = true)
public class AdminOrderController {
    OrderService orderService;

    @GetMapping
    @PreAuthorize("hasAuthority('ORDER_VIEW')")
    public ApiResponse<PageResponse<AdminOrderSummaryResponse>> getOrders(
            @RequestParam(required = false) String status,
            @RequestParam(value = "page", required = false, defaultValue = "1") Integer page,
            @RequestParam(value = "size", required = false, defaultValue = "10") Integer size) {
        return ApiResponse.<PageResponse<AdminOrderSummaryResponse>>builder()
                .result(orderService.getAdminOrders(status, page, size))
                .build();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('ORDER_VIEW')")
    public ApiResponse<OrderResponse> getOrder(@PathVariable String id) {
        return ApiResponse.<OrderResponse>builder()
                .result(orderService.getAdminOrderDetail(id))
                .build();
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('ORDER_UPDATE_STATUS')")
    public ApiResponse<OrderResponse> updateStatus(
            @PathVariable String id, @RequestBody OrderAdminStatusUpdateRequest request) {
        return ApiResponse.<OrderResponse>builder()
                .result(orderService.updateAdminOrderStatus(id, request))
                .build();
    }
}
