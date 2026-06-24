package com.xps.promotion.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.xps.promotion.entity.VoucherUsage;
import com.xps.promotion.entity.VoucherUsageStatus;

public interface VoucherUsageRepository extends JpaRepository<VoucherUsage, String> {
    Optional<VoucherUsage> findByOrderId(String orderId);

    long countByVoucherIdAndUserIdAndStatus(String voucherId, String userId, VoucherUsageStatus status);

    long countByVoucherIdAndStatus(String voucherId, VoucherUsageStatus status);
}
