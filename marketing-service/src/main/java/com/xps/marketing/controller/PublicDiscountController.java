package com.xps.marketing.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.xps.marketing.dto.ApiResponse;
import com.xps.marketing.dto.response.SiteWideDiscountResponse;
import com.xps.marketing.service.SiteWideDiscountService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/discounts")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PublicDiscountController {
    SiteWideDiscountService discountService;

    @GetMapping("/active")
    ApiResponse<SiteWideDiscountResponse> active() {
        return ApiResponse.<SiteWideDiscountResponse>builder()
                .result(discountService.findActiveDiscountForCustomers())
                .build();
    }
}
