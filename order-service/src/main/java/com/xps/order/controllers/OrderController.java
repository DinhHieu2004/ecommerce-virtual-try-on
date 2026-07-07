package com.xps.order.controllers;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import com.xps.order.dto.ApiResponse;
import com.xps.order.dto.requests.OrderRequest;
import com.xps.order.dto.requests.OrderStatusUpdateRequest;
import com.xps.order.dto.responses.DashboardAnalyticsResponse;
import com.xps.order.dto.responses.OrderPreviewResponse;
import com.xps.order.dto.responses.OrderResponse;
import com.xps.order.dto.responses.OrderSummaryResponse;
import com.xps.order.dto.responses.PageResponse;
import com.xps.order.dto.responses.SellerOrderSummaryResponse;
import com.xps.order.exception.AppException;
import com.xps.order.exception.ErrorCode;
import com.xps.order.services.OrderService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/orders")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.MODULE, makeFinal = true)
public class OrderController {

    OrderService orderService;

    @GetMapping("/my-order/detail/{id}")
    public ApiResponse<OrderResponse> getDetailOrder(@PathVariable String id) {

        OrderResponse response = orderService.getMyDetailOrder(id);
        return ApiResponse.<OrderResponse>builder().result(response).build();
    }

    @GetMapping("/my-order")
    public ApiResponse<List<OrderSummaryResponse>> getMySummaryOrder() {

        List<OrderSummaryResponse> response = orderService.getMySummaryOrder();
        return ApiResponse.<List<OrderSummaryResponse>>builder()
                .result(response)
                .build();
    }

    @GetMapping("/my-order/status/{status}")
    public ApiResponse<List<OrderSummaryResponse>> getMySummaryOrderByStatus(@PathVariable String status) {

        List<OrderSummaryResponse> response = orderService.getMySummaryOrderByStatus(status);
        return ApiResponse.<List<OrderSummaryResponse>>builder()
                .result(response)
                .build();
    }

    @PatchMapping("/my-order/{id}/confirm-delivered")
    public ApiResponse<OrderResponse> confirmDelivered(@PathVariable String id) {
        return ApiResponse.<OrderResponse>builder()
                .result(orderService.confirmDeliveredByBuyer(id))
                .build();
    }

    @PostMapping
    public ApiResponse<List<OrderResponse>> createOrder(@RequestBody OrderRequest request) throws Exception {
        List<OrderResponse> response = orderService.createOrder(request);
        return ApiResponse.<List<OrderResponse>>builder().result(response).build();
    }

    @PostMapping("/checkout")
    public ApiResponse<List<OrderResponse>> checkoutOrder(@RequestBody OrderRequest request) throws Exception {
        List<OrderResponse> response = orderService.checkoutOrder(request);
        return ApiResponse.<List<OrderResponse>>builder().result(response).build();
    }

    @PostMapping("/preview")
    public ApiResponse<OrderPreviewResponse> previewOrder(@RequestBody OrderRequest request) {
        return ApiResponse.<OrderPreviewResponse>builder()
                .result(orderService.previewOrder(request))
                .build();
    }

    @PutMapping("/{id}")
    public ApiResponse<OrderResponse> updateOrder(@PathVariable String id, @RequestBody OrderRequest request) {
        return ApiResponse.<OrderResponse>builder()
                .result(orderService
                        .updateOrder(id, request)
                        .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_EXISTED)))
                .build();
    }

    @GetMapping("/seller")
    public ApiResponse<PageResponse<SellerOrderSummaryResponse>> getSellerOrders(
            @RequestParam(value = "page", required = false, defaultValue = "1") Integer page,
            @RequestParam(value = "size", required = false, defaultValue = "10") Integer size) {
        return ApiResponse.<PageResponse<SellerOrderSummaryResponse>>builder()
                .result(orderService.getSellerOrders(page, size))
                .build();
    }

    @GetMapping("/seller/status/{status}")
    public ApiResponse<PageResponse<SellerOrderSummaryResponse>> getSellerOrdersByStatus(
            @PathVariable String status,
            @RequestParam(value = "page", required = false, defaultValue = "1") Integer page,
            @RequestParam(value = "size", required = false, defaultValue = "10") Integer size) {
        return ApiResponse.<PageResponse<SellerOrderSummaryResponse>>builder()
                .result(orderService.getSellerOrdersByStatus(status, page, size))
                .build();
    }

    @GetMapping("/seller/analytics")
    public ApiResponse<DashboardAnalyticsResponse> getSellerAnalytics(
            @RequestParam(value = "from", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
                    LocalDate from,
            @RequestParam(value = "to", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ApiResponse.<DashboardAnalyticsResponse>builder()
                .result(orderService.getSellerDashboardAnalytics(from, to))
                .build();
    }

    @GetMapping("/seller/detail/{id}")
    public ApiResponse<OrderResponse> getSellerOrderDetail(@PathVariable String id) {
        return ApiResponse.<OrderResponse>builder()
                .result(orderService.getSellerOrderDetail(id))
                .build();
    }

    @PatchMapping("/seller/{id}/status")
    public ApiResponse<OrderResponse> updateSellerOrderStatus(
            @PathVariable String id, @RequestBody OrderStatusUpdateRequest request) {
        if (request == null
                || request.getStatus() == null
                || request.getStatus().isBlank()) {
            throw new AppException(ErrorCode.INVALID_ORDER_STATUS);
        }

        return ApiResponse.<OrderResponse>builder()
                .result(orderService.updateSellerOrderStatus(id, request.getStatus()))
                .build();
    }

    @DeleteMapping("/seller/{id}")
    public ApiResponse<Void> deleteSellerOrder(@PathVariable String id) {
        orderService.deleteSellerOrder(id);
        return ApiResponse.<Void>builder().message("seller order deleted").build();
    }
}
