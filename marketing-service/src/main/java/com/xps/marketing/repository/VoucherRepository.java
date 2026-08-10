package com.xps.marketing.repository;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.xps.marketing.entity.Voucher;

public interface VoucherRepository extends JpaRepository<Voucher, String> {
    List<Voucher> findAllByOrderByCreatedAtDesc();

    Optional<Voucher> findByVoucherId(String voucherId);

    Optional<Voucher> findByCode(String code);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from Voucher v where v.code = :code")
    Optional<Voucher> findByCodeForUpdate(@Param("code") String code);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from Voucher v where v.voucherId = :voucherId")
    Optional<Voucher> findByVoucherIdForUpdate(@Param("voucherId") String voucherId);

    boolean existsByCode(String code);

    boolean existsByCodeAndVoucherIdNot(String code, String voucherId);
}
