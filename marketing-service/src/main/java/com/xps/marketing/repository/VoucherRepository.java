package com.xps.marketing.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.xps.marketing.entity.Voucher;

public interface VoucherRepository extends JpaRepository<Voucher, String> {
    List<Voucher> findAllByOrderByCreatedAtDesc();

    Optional<Voucher> findByVoucherId(String voucherId);

    Optional<Voucher> findByCode(String code);

    boolean existsByCode(String code);

    boolean existsByCodeAndVoucherIdNot(String code, String voucherId);
}
