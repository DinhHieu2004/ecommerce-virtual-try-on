package com.xps.promotion.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.xps.promotion.dto.ApiResponse;
import com.xps.promotion.dto.request.SiteWideDiscountUpsertRequest;
import com.xps.promotion.dto.response.SiteWideDiscountResponse;
import com.xps.promotion.service.SiteWideDiscountService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/admin/discounts")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AdminDiscountController {
    SiteWideDiscountService discountService;

    @GetMapping
    @PreAuthorize("hasAuthority('PROMOTION_VIEW')")
    ApiResponse<List<SiteWideDiscountResponse>> list() {
        return ApiResponse.<List<SiteWideDiscountResponse>>builder()
                .result(discountService.list())
                .build();
    }

    @GetMapping("/{discountId}")
    @PreAuthorize("hasAuthority('PROMOTION_VIEW')")
    ApiResponse<SiteWideDiscountResponse> detail(@PathVariable String discountId) {
        return ApiResponse.<SiteWideDiscountResponse>builder()
                .result(discountService.detail(discountId))
                .build();
    }

    @PostMapping
    @PreAuthorize("hasAuthority('PROMOTION_CREATE')")
    ApiResponse<SiteWideDiscountResponse> create(@RequestBody @Valid SiteWideDiscountUpsertRequest request) {
        return ApiResponse.<SiteWideDiscountResponse>builder()
                .result(discountService.create(request))
                .build();
    }

    @PutMapping("/{discountId}")
    @PreAuthorize("hasAuthority('PROMOTION_UPDATE')")
    ApiResponse<SiteWideDiscountResponse> update(
            @PathVariable String discountId, @RequestBody @Valid SiteWideDiscountUpsertRequest request) {
        return ApiResponse.<SiteWideDiscountResponse>builder()
                .result(discountService.update(discountId, request))
                .build();
    }

    @PostMapping("/{discountId}/activate")
    @PreAuthorize("hasAuthority('PROMOTION_UPDATE')")
    ApiResponse<SiteWideDiscountResponse> activate(@PathVariable String discountId) {
        return ApiResponse.<SiteWideDiscountResponse>builder()
                .result(discountService.activate(discountId))
                .build();
    }

    @PostMapping("/{discountId}/deactivate")
    @PreAuthorize("hasAuthority('PROMOTION_UPDATE')")
    ApiResponse<SiteWideDiscountResponse> deactivate(@PathVariable String discountId) {
        return ApiResponse.<SiteWideDiscountResponse>builder()
                .result(discountService.deactivate(discountId))
                .build();
    }

    @DeleteMapping("/{discountId}")
    @PreAuthorize("hasAuthority('PROMOTION_DELETE')")
    ApiResponse<Void> delete(@PathVariable String discountId) {
        discountService.delete(discountId);
        return ApiResponse.<Void>builder().build();
    }
}
