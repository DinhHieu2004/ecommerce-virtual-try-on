package com.xps.marketing.controller;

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

import com.xps.marketing.dto.ApiResponse;
import com.xps.marketing.dto.request.VoucherUpsertRequest;
import com.xps.marketing.dto.response.VoucherResponse;
import com.xps.marketing.service.VoucherService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/admin/vouchers")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AdminVoucherController {
    VoucherService voucherService;

    @GetMapping
    @PreAuthorize("hasAuthority('PROMOTION_VIEW')")
    ApiResponse<List<VoucherResponse>> list() {
        return ApiResponse.<List<VoucherResponse>>builder()
                .result(voucherService.listVouchers())
                .build();
    }

    @GetMapping("/{voucherId}")
    @PreAuthorize("hasAuthority('PROMOTION_VIEW')")
    ApiResponse<VoucherResponse> detail(@PathVariable String voucherId) {
        return ApiResponse.<VoucherResponse>builder()
                .result(voucherService.getVoucher(voucherId))
                .build();
    }

    @PostMapping
    @PreAuthorize("hasAuthority('PROMOTION_CREATE')")
    ApiResponse<VoucherResponse> create(@RequestBody @Valid VoucherUpsertRequest request) {
        return ApiResponse.<VoucherResponse>builder()
                .result(voucherService.createVoucher(request))
                .build();
    }

    @PutMapping("/{voucherId}")
    @PreAuthorize("hasAuthority('PROMOTION_UPDATE')")
    ApiResponse<VoucherResponse> update(
            @PathVariable String voucherId, @RequestBody @Valid VoucherUpsertRequest request) {
        return ApiResponse.<VoucherResponse>builder()
                .result(voucherService.updateVoucher(voucherId, request))
                .build();
    }

    @PostMapping("/{voucherId}/activate")
    @PreAuthorize("hasAuthority('PROMOTION_UPDATE')")
    ApiResponse<VoucherResponse> activate(@PathVariable String voucherId) {
        return ApiResponse.<VoucherResponse>builder()
                .result(voucherService.activateVoucher(voucherId))
                .build();
    }

    @PostMapping("/{voucherId}/deactivate")
    @PreAuthorize("hasAuthority('PROMOTION_UPDATE')")
    ApiResponse<VoucherResponse> deactivate(@PathVariable String voucherId) {
        return ApiResponse.<VoucherResponse>builder()
                .result(voucherService.deactivateVoucher(voucherId))
                .build();
    }

    @DeleteMapping("/{voucherId}")
    @PreAuthorize("hasAuthority('PROMOTION_DELETE')")
    ApiResponse<Void> delete(@PathVariable String voucherId) {
        voucherService.deleteVoucher(voucherId);
        return ApiResponse.<Void>builder().build();
    }
}
