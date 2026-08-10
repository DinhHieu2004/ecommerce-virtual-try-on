package com.xps.product.repository;

import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.xps.product.entity.ProductCreationTaskExecution;

@Repository
public interface ProductCreationTaskExecutionRepository extends JpaRepository<ProductCreationTaskExecution, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from ProductCreationTaskExecution e where e.productId = :productId and e.taskType = :taskType")
    Optional<ProductCreationTaskExecution> findForUpdate(
            @Param("productId") String productId, @Param("taskType") String taskType);
}
