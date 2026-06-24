package com.xps.product.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.xps.product.entity.ClassificationOption;

@Repository
public interface ClassificationOptionRepository extends JpaRepository<ClassificationOption, String> {

    /**
     * Tra cứu ClassificationOption dựa trên:
     * 1. productId (thông qua relationship classification.product)
     * 2. Tên của ProductClassification (thông qua trường 'classification')
     * 3. Tên của tùy chọn (thông qua trường 'optionName')
     */
    Optional<ClassificationOption> findByClassificationProductProductIdAndClassificationClassificationNameAndOptionName(
            String productId, String classificationName, String optionName);

    void deleteByClassification_Product_ProductId(String productId);
}
