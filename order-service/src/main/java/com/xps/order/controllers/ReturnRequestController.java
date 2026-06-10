package com.xps.order.controllers;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;

import com.xps.order.dto.ApiResponse;
import com.xps.order.dto.requests.ReturnRequestCreateRequest;
import com.xps.order.dto.requests.ReturnRequestReviewRequest;
import com.xps.order.dto.responses.ReturnRequestResponse;
import com.xps.order.services.ReturnRequestService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/orders/returns")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.MODULE, makeFinal = true)
public class ReturnRequestController {

    ReturnRequestService returnRequestService;

    @PostMapping
    public ApiResponse<ReturnRequestResponse> create(@Valid @RequestBody ReturnRequestCreateRequest request) {
        return ApiResponse.<ReturnRequestResponse>builder()
                .result(returnRequestService.createReturnRequest(request))
                .build();
    }

    @GetMapping("/my")
    public ApiResponse<List<ReturnRequestResponse>> getMyRequests() {
        return ApiResponse.<List<ReturnRequestResponse>>builder()
                .result(returnRequestService.getMyReturnRequests())
                .build();
    }

    @GetMapping("/{id}")
    public ApiResponse<ReturnRequestResponse> getMyDetail(@PathVariable String id) {
        return ApiResponse.<ReturnRequestResponse>builder()
                .result(returnRequestService.getMyReturnRequestDetail(id))
                .build();
    }

    @PatchMapping("/{id}/buyer/returning")
    public ApiResponse<ReturnRequestResponse> markReturning(@PathVariable String id) {
        return ApiResponse.<ReturnRequestResponse>builder()
                .result(returnRequestService.markReturning(id))
                .build();
    }

    @PatchMapping("/{id}/seller/review")
    public ApiResponse<ReturnRequestResponse> review(
            @PathVariable String id, @Valid @RequestBody ReturnRequestReviewRequest request) {
        return ApiResponse.<ReturnRequestResponse>builder()
                .result(returnRequestService.reviewReturnRequest(id, request))
                .build();
    }

    @PatchMapping("/{id}/seller/received")
    public ApiResponse<ReturnRequestResponse> confirmReceived(
            @PathVariable String id, @RequestParam(value = "note", required = false) String note) {
        return ApiResponse.<ReturnRequestResponse>builder()
                .result(returnRequestService.confirmReturnedGoods(id, note))
                .build();
    }

    @GetMapping("/seller")
    public ApiResponse<List<ReturnRequestResponse>> getSellerRequests(
            @RequestParam(value = "status", required = false) String status) {
        return ApiResponse.<List<ReturnRequestResponse>>builder()
                .result(returnRequestService.getSellerReturnRequests(status))
                .build();
    }

    @GetMapping("/seller/{id}")
    public ApiResponse<ReturnRequestResponse> getSellerDetail(@PathVariable String id) {
        return ApiResponse.<ReturnRequestResponse>builder()
                .result(returnRequestService.getSellerReturnRequestDetail(id))
                .build();
    }
}
