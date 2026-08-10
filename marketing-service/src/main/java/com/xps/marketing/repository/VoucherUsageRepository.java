package com.xps.marketing.repository;

import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.xps.marketing.entity.VoucherUsage;
import com.xps.marketing.entity.VoucherUsageStatus;

public interface VoucherUsageRepository extends JpaRepository<VoucherUsage, String> {
    Optional<VoucherUsage> findByOrderId(String orderId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from VoucherUsage u where u.orderId = :orderId")
    Optional<VoucherUsage> findByOrderIdForUpdate(@Param("orderId") String orderId);

    long countByVoucherIdAndUserIdAndStatus(String voucherId, String userId, VoucherUsageStatus status);

    long countByVoucherIdAndStatus(String voucherId, VoucherUsageStatus status);
}
