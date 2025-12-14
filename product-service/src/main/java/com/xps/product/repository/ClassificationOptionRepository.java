package com.xps.product.repository;

import com.xps.product.Entity.ClassificationOption;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ClassificationOptionRepository extends JpaRepository<ClassificationOption, String> {

    /**
     * Tra cứu ClassificationOption dựa trên:
     * 1. Tên của ProductClassification (thông qua trường 'classification')
     * 2. Tên của tùy chọn (thông qua trường 'optionName')
     */
    Optional<ClassificationOption> findByClassificationClassificationNameAndOptionName(
            String classificationName,
            String optionName
    );
}