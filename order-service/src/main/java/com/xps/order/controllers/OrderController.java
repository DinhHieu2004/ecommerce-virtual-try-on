package com.xps.order.controllers;

import java.util.List;

import org.springframework.web.bind.annotation.*;

import com.xps.order.dto.ApiResponse;
import com.xps.order.dto.requests.OrderRequest;
import com.xps.order.dto.responses.OrderPreviewResponse;
import com.xps.order.dto.responses.OrderResponse;
import com.xps.order.dto.responses.OrderSummaryResponse;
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

    @PostMapping
    public ApiResponse<List<OrderResponse>> createOrder(@RequestBody OrderRequest request) throws Exception {
        List<OrderResponse> response = orderService.createOrder(request);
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
}
