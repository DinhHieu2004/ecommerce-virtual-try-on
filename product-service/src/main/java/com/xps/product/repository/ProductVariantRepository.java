package com.xps.product.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.xps.product.entity.ProductVariant;

@Repository
public interface ProductVariantRepository extends JpaRepository<ProductVariant, String> {
    boolean existsBySku(String sku);

    List<ProductVariant> findBySkuIn(Collection<String> skus);

    @Query(
            """
		SELECT v.product.productId, MIN(v.price)
		FROM ProductVariant v
		WHERE v.product.productId IN :productIds
		GROUP BY v.product.productId
	""")
    List<Object[]> findMinPriceByProductIds(List<String> productIds);

    List<ProductVariant> findByProduct_ProductId(String productId);

    List<ProductVariant> findByProduct_ProductIdIn(Collection<String> productIds);

    @Query("SELECT v FROM ProductVariant v " + "JOIN v.variantOptions vo "
            + "WHERE vo.option.optionId IN :optionIds "
            + "GROUP BY v.variantId "
            + "HAVING COUNT(DISTINCT vo.option.optionId) = :size "
            + "AND (SELECT COUNT(vo2) FROM VariantOption vo2 WHERE vo2.variant = v) = :size")
    Optional<ProductVariant> findByExactOptionIds(@Param("optionIds") Set<String> optionIds, @Param("size") long size);

    @Modifying
    @Query(
            """
			UPDATE ProductVariant pv
			SET pv.stockQuantity = pv.stockQuantity - :quantity
			WHERE pv.variantId = :variantId
			AND pv.stockQuantity >= :quantity

			""")
    int decreaseStock(@Param("variantId") String variantId, @Param("quantity") int quantity);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT v FROM ProductVariant v WHERE v.variantId = :id")
    Optional<ProductVariant> findByIdWithLock(@Param("id") String id);

    void deleteByProduct_ProductId(String productId);
}
