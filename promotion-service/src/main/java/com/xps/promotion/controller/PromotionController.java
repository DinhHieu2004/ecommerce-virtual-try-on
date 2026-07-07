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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.xps.promotion.dto.ApiResponse;
import com.xps.promotion.dto.request.PromotionUpsertRequest;
import com.xps.promotion.dto.response.PromotionResponse;
import com.xps.promotion.entity.PromotionStatus;
import com.xps.promotion.entity.PromotionType;
import com.xps.promotion.service.PromotionService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/promotions")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PromotionController {
    PromotionService promotionService;

    @PostMapping
    @PreAuthorize("hasAuthority('PROMOTION_CREATE')")
    ApiResponse<PromotionResponse> create(@RequestBody @Valid PromotionUpsertRequest request) {
        return ApiResponse.<PromotionResponse>builder()
                .result(promotionService.createPromotion(request))
                .build();
    }

    @PutMapping("/{promotionId}")
    @PreAuthorize("hasAuthority('PROMOTION_UPDATE')")
    ApiResponse<PromotionResponse> update(
            @PathVariable String promotionId, @RequestBody @Valid PromotionUpsertRequest request) {
        return ApiResponse.<PromotionResponse>builder()
                .result(promotionService.updatePromotion(promotionId, request))
                .build();
    }

    @DeleteMapping("/{promotionId}")
    @PreAuthorize("hasAuthority('PROMOTION_DELETE')")
    ApiResponse<Void> delete(@PathVariable String promotionId) {
        promotionService.deletePromotion(promotionId);
        return ApiResponse.<Void>builder().build();
    }

    @GetMapping("/{promotionId}")
    ApiResponse<PromotionResponse> get(@PathVariable String promotionId) {
        return ApiResponse.<PromotionResponse>builder()
                .result(promotionService.getPromotion(promotionId))
                .build();
    }

    @GetMapping
    ApiResponse<List<PromotionResponse>> list(
            @RequestParam(required = false) PromotionType type,
            @RequestParam(required = false) PromotionStatus status) {
        return ApiResponse.<List<PromotionResponse>>builder()
                .result(promotionService.listPromotions(type, status))
                .build();
    }

    @GetMapping("/active/list")
    ApiResponse<List<PromotionResponse>> activePromotions() {
        return ApiResponse.<List<PromotionResponse>>builder()
                .result(promotionService.getActivePromotions())
                .build();
    }

    @PostMapping("/{promotionId}/activate")
    @PreAuthorize("hasAuthority('PROMOTION_UPDATE')")
    ApiResponse<PromotionResponse> activate(@PathVariable String promotionId) {
        return ApiResponse.<PromotionResponse>builder()
                .result(promotionService.activatePromotion(promotionId))
                .build();
    }

    @PostMapping("/{promotionId}/deactivate")
    @PreAuthorize("hasAuthority('PROMOTION_UPDATE')")
    ApiResponse<PromotionResponse> deactivate(@PathVariable String promotionId) {
        return ApiResponse.<PromotionResponse>builder()
                .result(promotionService.deactivatePromotion(promotionId))
                .build();
    }
}
