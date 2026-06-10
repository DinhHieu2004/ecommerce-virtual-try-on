package com.xps.promotion.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.xps.promotion.dto.ApiResponse;
import com.xps.promotion.dto.request.VoucherUpsertRequest;
import com.xps.promotion.dto.response.VoucherResponse;
import com.xps.promotion.service.VoucherService;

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
    ApiResponse<List<VoucherResponse>> list() {
        return ApiResponse.<List<VoucherResponse>>builder()
                .result(voucherService.listVouchers())
                .build();
    }

    @GetMapping("/{voucherId}")
    ApiResponse<VoucherResponse> detail(@PathVariable String voucherId) {
        return ApiResponse.<VoucherResponse>builder()
                .result(voucherService.getVoucher(voucherId))
                .build();
    }

    @PostMapping
    ApiResponse<VoucherResponse> create(@RequestBody @Valid VoucherUpsertRequest request) {
        return ApiResponse.<VoucherResponse>builder()
                .result(voucherService.createVoucher(request))
                .build();
    }

    @PutMapping("/{voucherId}")
    ApiResponse<VoucherResponse> update(
            @PathVariable String voucherId, @RequestBody @Valid VoucherUpsertRequest request) {
        return ApiResponse.<VoucherResponse>builder()
                .result(voucherService.updateVoucher(voucherId, request))
                .build();
    }

    @PostMapping("/{voucherId}/activate")
    ApiResponse<VoucherResponse> activate(@PathVariable String voucherId) {
        return ApiResponse.<VoucherResponse>builder()
                .result(voucherService.activateVoucher(voucherId))
                .build();
    }

    @PostMapping("/{voucherId}/deactivate")
    ApiResponse<VoucherResponse> deactivate(@PathVariable String voucherId) {
        return ApiResponse.<VoucherResponse>builder()
                .result(voucherService.deactivateVoucher(voucherId))
                .build();
    }

    @DeleteMapping("/{voucherId}")
    ApiResponse<Void> delete(@PathVariable String voucherId) {
        voucherService.deleteVoucher(voucherId);
        return ApiResponse.<Void>builder().build();
    }
}
