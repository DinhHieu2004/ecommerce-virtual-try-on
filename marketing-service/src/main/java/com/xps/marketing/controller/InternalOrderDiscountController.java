package com.xps.marketing.controller;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.xps.marketing.dto.ApiResponse;
import com.xps.marketing.dto.internal.OrderDiscountQuoteResponse;
import com.xps.marketing.dto.internal.VoucherUsageRequest;
import com.xps.marketing.dto.internal.VoucherValidationRequest;
import com.xps.marketing.service.SiteWideDiscountService;
import com.xps.marketing.service.VoucherService;
import com.xps.marketing.service.VoucherUsageService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/internal/order-discounts")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class InternalOrderDiscountController {
    SiteWideDiscountService siteWideDiscountService;
    VoucherService voucherService;
    VoucherUsageService voucherUsageService;

    @GetMapping("/sitewide")
    ApiResponse<OrderDiscountQuoteResponse> siteWideDiscount() {
        return ApiResponse.<OrderDiscountQuoteResponse>builder()
                .result(siteWideDiscountService.findActiveDiscountQuote())
                .build();
    }

    @PostMapping("/voucher/validate")
    ApiResponse<OrderDiscountQuoteResponse> validateVoucher(@RequestBody @Valid VoucherValidationRequest request) {
        return ApiResponse.<OrderDiscountQuoteResponse>builder()
                .result(voucherService.validateVoucherForOrder(request))
                .build();
    }

    @PostMapping("/voucher/usages")
    ApiResponse<Void> recordVoucherUsage(@RequestBody @Valid VoucherUsageRequest request) {
        voucherUsageService.recordUsage(request);
        return ApiResponse.<Void>builder().build();
    }

    @DeleteMapping("/voucher/usages/{orderId}")
    ApiResponse<Void> revokeVoucherUsage(@PathVariable String orderId) {
        voucherUsageService.revokeUsageByOrderId(orderId);
        return ApiResponse.<Void>builder().build();
    }
}
