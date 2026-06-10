package com.xps.product.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.xps.product.entity.ProductImage;

@Repository
public interface ProductImageRepository extends JpaRepository<ProductImage, String> {

    @Query(
            """
		SELECT pi
		FROM ProductImage pi
		WHERE pi.product.productId IN :productIds
		AND pi.displayOrder = 1
	""")
    List<ProductImage> findFirstImages(List<String> productIds);

    List<ProductImage> findByProduct_ProductIdOrderByDisplayOrderAsc(String productId);

    void deleteByProduct_ProductId(String productId);
}
