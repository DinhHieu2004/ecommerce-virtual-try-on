package com.xps.marketing.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.xps.marketing.dto.internal.VoucherUsageRequest;
import com.xps.marketing.entity.Voucher;
import com.xps.marketing.entity.VoucherStatus;
import com.xps.marketing.entity.VoucherUsage;
import com.xps.marketing.entity.VoucherUsageStatus;
import com.xps.marketing.exception.AppException;
import com.xps.marketing.exception.ErrorCode;
import com.xps.marketing.repository.VoucherRepository;
import com.xps.marketing.repository.VoucherUsageRepository;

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

        Voucher voucher = voucherRepository
                .findByCodeForUpdate(request.getVoucherCode().trim().toUpperCase())
                .orElseThrow(() -> new AppException(ErrorCode.VOUCHER_NOT_FOUND));
        if (voucher.getStatus() != VoucherStatus.ACTIVE) {
            throw new AppException(ErrorCode.VOUCHER_NOT_FOUND);
        }

        Optional<VoucherUsage> existing = voucherUsageRepository.findByOrderIdForUpdate(
                request.getOrderId().trim());
        if (existing.isPresent()) {
            VoucherUsage usage = existing.get();
            if (usage.getStatus() == VoucherUsageStatus.ACTIVE) {
                assertSameUsage(usage, voucher, request);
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

        voucherUsageRepository.findByOrderId(orderId.trim()).ifPresent(snapshot -> {
            Voucher voucher = voucherRepository
                    .findByVoucherIdForUpdate(snapshot.getVoucherId())
                    .orElse(null);
            VoucherUsage usage = voucherUsageRepository
                    .findByOrderIdForUpdate(orderId.trim())
                    .orElse(null);
            if (usage == null) {
                return;
            }
            if (usage.getStatus() == VoucherUsageStatus.REVOKED) {
                return;
            }

            usage.setStatus(VoucherUsageStatus.REVOKED);
            voucherUsageRepository.save(usage);

            if (voucher != null) {
                voucher.setUsedCount(Math.max(defaultInt(voucher.getUsedCount()) - 1, 0));
                voucherRepository.save(voucher);
            }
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
        if (defaultInt(voucher.getUsedCount()) != activeUsageCount) {
            voucher.setUsedCount(Math.toIntExact(activeUsageCount));
        }
        if (voucher.getUsageLimit() != null && activeUsageCount >= voucher.getUsageLimit()) {
            throw new AppException(ErrorCode.VOUCHER_USAGE_LIMIT_EXCEEDED);
        }

        long activeUserUsageCount = countActiveByVoucherIdAndUserId(voucher.getVoucherId(), userId);
        if (voucher.getPerUserLimit() != null && activeUserUsageCount >= voucher.getPerUserLimit()) {
            throw new AppException(ErrorCode.VOUCHER_PER_USER_LIMIT_EXCEEDED);
        }
    }

    private void assertSameUsage(VoucherUsage usage, Voucher voucher, VoucherUsageRequest request) {
        if (!usage.getVoucherId().equals(voucher.getVoucherId())
                || !usage.getUserId().equals(request.getUserId().trim())
                || compare(usage.getOrderAmount(), request.getOrderAmount()) != 0
                || compare(usage.getDiscountAmount(), request.getDiscountAmount()) != 0) {
            throw new AppException(ErrorCode.VOUCHER_USAGE_CONFLICT);
        }
    }

    private int compare(BigDecimal left, BigDecimal right) {
        if (left == null || right == null) {
            return left == right ? 0 : 1;
        }
        return left.compareTo(right);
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
