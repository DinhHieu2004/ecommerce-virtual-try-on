package com.xps.order.repositories;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.xps.order.entity.VariantPromotionMirror;

public interface VariantPromotionMirrorRepository extends JpaRepository<VariantPromotionMirror, String> {
    List<VariantPromotionMirror> findByVariantIdIn(Collection<String> variantIds);

    List<VariantPromotionMirror> findByVariantId(String variantId);
}
