package com.xps.marketing.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.marketing.dto.internal.OrderDiscountQuoteResponse;
import com.xps.marketing.dto.internal.VoucherValidationRequest;
import com.xps.marketing.dto.request.VoucherUpsertRequest;
import com.xps.marketing.dto.response.VoucherResponse;
import com.xps.marketing.entity.Voucher;
import com.xps.marketing.entity.VoucherStatus;
import com.xps.marketing.exception.AppException;
import com.xps.marketing.exception.ErrorCode;
import com.xps.marketing.repository.VoucherRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class VoucherService {
    VoucherRepository voucherRepository;
    VoucherUsageService voucherUsageService;

    public List<VoucherResponse> listVouchers() {
        return voucherRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    public VoucherResponse getVoucher(String voucherId) {
        return toResponse(findVoucher(voucherId));
    }

    @Transactional
    public VoucherResponse createVoucher(VoucherUpsertRequest request) {
        validateRequest(request, null);
        Voucher voucher = new Voucher();
        applyRequest(voucher, request);
        return toResponse(voucherRepository.save(voucher));
    }

    @Transactional
    public VoucherResponse updateVoucher(String voucherId, VoucherUpsertRequest request) {
        Voucher voucher = findVoucher(voucherId);
        validateRequest(request, voucherId);
        Integer usedCount = voucher.getUsedCount();
        applyRequest(voucher, request);
        voucher.setUsedCount(usedCount);
        return toResponse(voucherRepository.save(voucher));
    }

    @Transactional
    public void deleteVoucher(String voucherId) {
        Voucher voucher = findVoucher(voucherId);
        voucherRepository.delete(voucher);
    }

    public OrderDiscountQuoteResponse validateVoucherForOrder(VoucherValidationRequest request) {
        if (request == null
                || request.getUserId() == null
                || request.getUserId().isBlank()
                || request.getVoucherCode() == null
                || request.getVoucherCode().isBlank()) {
            return OrderDiscountQuoteResponse.builder()
                    .discountSource("VOUCHER")
                    .applicable(false)
                    .reason("User id or voucher code is empty")
                    .build();
        }

        Voucher voucher = voucherRepository
                .findByCode(request.getVoucherCode().trim().toUpperCase())
                .orElse(null);
        if (voucher == null) {
            return OrderDiscountQuoteResponse.builder()
                    .discountSource("VOUCHER")
                    .applicable(false)
                    .reason("Voucher not found")
                    .build();
        }

        Instant now = Instant.now();
        if (voucher.getStatus() != VoucherStatus.ACTIVE
                || voucher.getStartTime() == null
                || voucher.getEndTime() == null
                || !voucher.getStartTime().isBefore(now)
                || !voucher.getEndTime().isAfter(now)) {
            return toRejectedQuote(voucher, "Voucher is not active");
        }

        BigDecimal currentPrice = normalizeMoney(request.getCurrentPrice());
        if (voucher.getMinOrderValue() != null && currentPrice.compareTo(voucher.getMinOrderValue()) < 0) {
            return toRejectedQuote(voucher, "Order does not meet minimum voucher value");
        }

        long activeUsageCount = voucherUsageService.countActiveByVoucherId(voucher.getVoucherId());
        if (voucher.getUsageLimit() != null && activeUsageCount >= voucher.getUsageLimit()) {
            return toRejectedQuote(voucher, "Voucher usage limit reached");
        }

        long activeUserUsageCount =
                voucherUsageService.countActiveByVoucherIdAndUserId(voucher.getVoucherId(), request.getUserId());
        if (voucher.getPerUserLimit() != null && activeUserUsageCount >= voucher.getPerUserLimit()) {
            return toRejectedQuote(voucher, "Voucher per-user limit reached");
        }

        return OrderDiscountQuoteResponse.builder()
                .discountId(voucher.getVoucherId())
                .code(voucher.getCode())
                .name(voucher.getName())
                .discountSource("VOUCHER")
                .discountType(voucher.getDiscountType().name())
                .discountValue(voucher.getDiscountValue().setScale(2, RoundingMode.HALF_UP))
                .maxDiscountAmount(scaleNullable(voucher.getMaxDiscountAmount()))
                .minOrderValue(scaleNullable(voucher.getMinOrderValue()))
                .status(voucher.getStatus().name())
                .startTime(voucher.getStartTime())
                .endTime(voucher.getEndTime())
                .applicable(true)
                .build();
    }

    @Transactional
    public VoucherResponse activateVoucher(String voucherId) {
        Voucher voucher = findVoucher(voucherId);
        voucher.setStatus(resolveStatus(voucher.getStartTime(), voucher.getEndTime(), Instant.now()));
        return toResponse(voucherRepository.save(voucher));
    }

    @Transactional
    public VoucherResponse deactivateVoucher(String voucherId) {
        Voucher voucher = findVoucher(voucherId);
        voucher.setStatus(VoucherStatus.DISABLED);
        return toResponse(voucherRepository.save(voucher));
    }

    private Voucher findVoucher(String voucherId) {
        return voucherRepository
                .findByVoucherId(voucherId)
                .orElseThrow(() -> new AppException(ErrorCode.VOUCHER_NOT_FOUND));
    }

    private void applyRequest(Voucher voucher, VoucherUpsertRequest request) {
        voucher.setCode(request.getCode().trim().toUpperCase());
        voucher.setName(request.getName().trim());
        voucher.setDescription(request.getDescription());
        voucher.setDiscountType(request.getDiscountType());
        voucher.setDiscountValue(request.getDiscountValue().setScale(2, RoundingMode.HALF_UP));
        voucher.setMinOrderValue(scaleNullable(request.getMinOrderValue()));
        voucher.setMaxDiscountAmount(scaleNullable(request.getMaxDiscountAmount()));
        voucher.setUsageLimit(defaultPositive(request.getUsageLimit(), null));
        voucher.setPerUserLimit(defaultPositive(request.getPerUserLimit(), 1));
        voucher.setStartTime(request.getStartTime());
        voucher.setEndTime(request.getEndTime());
        voucher.setStatus(resolveStatus(request.getStartTime(), request.getEndTime(), Instant.now()));
    }

    private OrderDiscountQuoteResponse toRejectedQuote(Voucher voucher, String reason) {
        return OrderDiscountQuoteResponse.builder()
                .discountId(voucher.getVoucherId())
                .code(voucher.getCode())
                .name(voucher.getName())
                .discountSource("VOUCHER")
                .discountType(voucher.getDiscountType().name())
                .discountValue(voucher.getDiscountValue().setScale(2, RoundingMode.HALF_UP))
                .maxDiscountAmount(scaleNullable(voucher.getMaxDiscountAmount()))
                .minOrderValue(scaleNullable(voucher.getMinOrderValue()))
                .status(voucher.getStatus().name())
                .startTime(voucher.getStartTime())
                .endTime(voucher.getEndTime())
                .applicable(false)
                .reason(reason)
                .build();
    }

    private void validateRequest(VoucherUpsertRequest request, String currentVoucherId) {
        if (request.getStartTime() == null
                || request.getEndTime() == null
                || !request.getStartTime().isBefore(request.getEndTime())) {
            throw new AppException(ErrorCode.INVALID_VOUCHER_TIME_RANGE);
        }

        String code = request.getCode().trim().toUpperCase();
        boolean duplicated = currentVoucherId == null
                ? voucherRepository.existsByCode(code)
                : voucherRepository.existsByCodeAndVoucherIdNot(code, currentVoucherId);
        if (duplicated) {
            throw new AppException(ErrorCode.VOUCHER_CODE_ALREADY_EXISTS);
        }
    }

    private VoucherResponse toResponse(Voucher voucher) {
        int remainingUsage = voucher.getUsageLimit() == null
                ? -1
                : Math.max(voucher.getUsageLimit() - defaultInt(voucher.getUsedCount()), 0);

        return VoucherResponse.builder()
                .voucherId(voucher.getVoucherId())
                .code(voucher.getCode())
                .name(voucher.getName())
                .description(voucher.getDescription())
                .discountType(voucher.getDiscountType())
                .discountValue(voucher.getDiscountValue())
                .minOrderValue(voucher.getMinOrderValue())
                .maxDiscountAmount(voucher.getMaxDiscountAmount())
                .usageLimit(voucher.getUsageLimit())
                .usedCount(voucher.getUsedCount())
                .remainingUsage(voucher.getUsageLimit() == null ? null : remainingUsage)
                .perUserLimit(voucher.getPerUserLimit())
                .startTime(voucher.getStartTime())
                .endTime(voucher.getEndTime())
                .status(voucher.getStatus())
                .createdAt(voucher.getCreatedAt())
                .updatedAt(voucher.getUpdatedAt())
                .build();
    }

    private VoucherStatus resolveStatus(Instant startTime, Instant endTime, Instant now) {
        if (!startTime.isBefore(endTime)) {
            throw new AppException(ErrorCode.INVALID_VOUCHER_TIME_RANGE);
        }
        if (!now.isBefore(endTime)) {
            return VoucherStatus.EXPIRED;
        }
        if (now.isBefore(startTime)) {
            return VoucherStatus.SCHEDULED;
        }
        return VoucherStatus.ACTIVE;
    }

    private BigDecimal scaleNullable(BigDecimal value) {
        return value == null ? null : value.setScale(2, RoundingMode.HALF_UP);
    }

    private Integer defaultPositive(Integer value, Integer fallback) {
        if (value == null || value <= 0) {
            return fallback;
        }
        return value;
    }

    private BigDecimal normalizeMoney(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value.setScale(2, RoundingMode.HALF_UP);
    }

    private int defaultInt(Integer value) {
        return value == null ? 0 : value;
    }
}
