package com.xps.promotion.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.xps.promotion.dto.internal.VoucherUsageRequest;
import com.xps.promotion.entity.Voucher;
import com.xps.promotion.entity.VoucherStatus;
import com.xps.promotion.entity.VoucherUsage;
import com.xps.promotion.entity.VoucherUsageStatus;
import com.xps.promotion.exception.AppException;
import com.xps.promotion.exception.ErrorCode;
import com.xps.promotion.repository.VoucherRepository;
import com.xps.promotion.repository.VoucherUsageRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class VoucherUsageService {
    VoucherUsageRepository voucherUsageRepository;
    VoucherRepository voucherRepository;

    public long countActiveByVoucherIdAndUserId(String voucherId, String userId) {
        if (!StringUtils.hasText(voucherId) || !StringUtils.hasText(userId)) {
            return 0L;
        }
        return voucherUsageRepository.countByVoucherIdAndUserIdAndStatus(voucherId, userId, VoucherUsageStatus.ACTIVE);
    }

    public long countActiveByVoucherId(String voucherId) {
        if (!StringUtils.hasText(voucherId)) {
            return 0L;
        }
        return voucherUsageRepository.countByVoucherIdAndStatus(voucherId, VoucherUsageStatus.ACTIVE);
    }

    @Transactional
    public VoucherUsage recordUsage(VoucherUsageRequest request) {
        validateRequest(request);

        Voucher voucher = findVoucherByCode(request.getVoucherCode());
        if (voucher.getStatus() != VoucherStatus.ACTIVE) {
            throw new AppException(ErrorCode.VOUCHER_NOT_FOUND);
        }

        Optional<VoucherUsage> existing = voucherUsageRepository.findByOrderId(request.getOrderId());
        if (existing.isPresent()) {
            VoucherUsage usage = existing.get();
            if (usage.getStatus() == VoucherUsageStatus.ACTIVE) {
                return usage;
            }
        }

        assertUsageCapacity(voucher, request.getUserId());

        if (existing.isPresent()) {
            VoucherUsage usage = existing.get();
            usage.setVoucherId(voucher.getVoucherId());
            usage.setVoucherCode(voucher.getCode());
            usage.setUserId(request.getUserId().trim());
            usage.setOrderAmount(scale(request.getOrderAmount()));
            usage.setDiscountAmount(scale(request.getDiscountAmount()));
            usage.setStatus(VoucherUsageStatus.ACTIVE);
            VoucherUsage saved = voucherUsageRepository.save(usage);
            voucher.setUsedCount(increment(voucher.getUsedCount()));
            voucherRepository.save(voucher);
            return saved;
        }

        VoucherUsage usage = VoucherUsage.builder()
                .voucherId(voucher.getVoucherId())
                .voucherCode(voucher.getCode())
                .userId(request.getUserId().trim())
                .orderId(request.getOrderId().trim())
                .orderAmount(scale(request.getOrderAmount()))
                .discountAmount(scale(request.getDiscountAmount()))
                .status(VoucherUsageStatus.ACTIVE)
                .build();

        VoucherUsage saved = voucherUsageRepository.save(usage);
        voucher.setUsedCount(increment(voucher.getUsedCount()));
        voucherRepository.save(voucher);
        return saved;
    }

    @Transactional
    public void revokeUsageByOrderId(String orderId) {
        if (!StringUtils.hasText(orderId)) {
            return;
        }

        voucherUsageRepository.findByOrderId(orderId.trim()).ifPresent(usage -> {
            if (usage.getStatus() == VoucherUsageStatus.REVOKED) {
                return;
            }

            usage.setStatus(VoucherUsageStatus.REVOKED);
            voucherUsageRepository.save(usage);

            voucherRepository.findByVoucherId(usage.getVoucherId()).ifPresent(voucher -> {
                voucher.setUsedCount(Math.max(defaultInt(voucher.getUsedCount()) - 1, 0));
                voucherRepository.save(voucher);
            });
        });
    }

    private void validateRequest(VoucherUsageRequest request) {
        if (request == null
                || !StringUtils.hasText(request.getOrderId())
                || !StringUtils.hasText(request.getUserId())
                || !StringUtils.hasText(request.getVoucherCode())) {
            throw new AppException(ErrorCode.INVALID_KEY);
        }
    }

    private Voucher findVoucherByCode(String voucherCode) {
        return voucherRepository
                .findByCode(voucherCode.trim().toUpperCase())
                .orElseThrow(() -> new AppException(ErrorCode.VOUCHER_NOT_FOUND));
    }

    private void assertUsageCapacity(Voucher voucher, String userId) {
        long activeUsageCount = countActiveByVoucherId(voucher.getVoucherId());
        if (voucher.getUsageLimit() != null && activeUsageCount >= voucher.getUsageLimit()) {
            throw new AppException(ErrorCode.VOUCHER_USAGE_LIMIT_EXCEEDED);
        }

        long activeUserUsageCount = countActiveByVoucherIdAndUserId(voucher.getVoucherId(), userId);
        if (voucher.getPerUserLimit() != null && activeUserUsageCount >= voucher.getPerUserLimit()) {
            throw new AppException(ErrorCode.VOUCHER_PER_USER_LIMIT_EXCEEDED);
        }
    }

    private BigDecimal scale(BigDecimal value) {
        return value == null ? null : value.setScale(2, RoundingMode.HALF_UP);
    }

    private int increment(Integer value) {
        return defaultInt(value) + 1;
    }

    private int defaultInt(Integer value) {
        return value == null ? 0 : value;
    }
}
