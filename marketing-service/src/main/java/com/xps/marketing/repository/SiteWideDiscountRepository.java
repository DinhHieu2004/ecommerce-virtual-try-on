package com.xps.marketing.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.xps.marketing.entity.SiteWideDiscount;

public interface SiteWideDiscountRepository extends JpaRepository<SiteWideDiscount, String> {
    List<SiteWideDiscount> findAllByOrderByCreatedAtDesc();

    Optional<SiteWideDiscount> findByDiscountId(String discountId);

    boolean existsByCode(String code);

    boolean existsByCodeAndDiscountIdNot(String code, String discountId);
}
