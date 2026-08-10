package com.xps.product.service;

import java.time.Duration;
import java.time.Instant;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.xps.product.entity.ProductCreationTaskExecution;
import com.xps.product.entity.ProductCreationTaskStatus;
import com.xps.product.entity.ProductStatus;
import com.xps.product.repository.ProductCreationTaskExecutionRepository;
import com.xps.product.repository.ProductRepository;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
public class ProductCreationTaskExecutionService {
    private final ProductCreationTaskExecutionRepository executionRepository;
    private final ProductRepository productRepository;
    private final TransactionTemplate transactionTemplate;

    public ProductCreationTaskExecutionService(
            ProductCreationTaskExecutionRepository executionRepository,
            ProductRepository productRepository,
            PlatformTransactionManager transactionManager) {
        this.executionRepository = executionRepository;
        this.productRepository = productRepository;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    public void execute(String productId, String taskType, Runnable task) {
        String executionId = claim(productId, taskType);
        if (executionId == null || !isStillCreating(productId)) return;

        try {
            task.run();
            update(executionId, ProductCreationTaskStatus.COMPLETED, null);
        } catch (RuntimeException exception) {
            update(executionId, ProductCreationTaskStatus.FAILED, exception.getMessage());
            throw exception;
        }
    }

    private String claim(String productId, String taskType) {
        try {
            return transactionTemplate.execute(status -> {
                Instant now = Instant.now();
                ProductCreationTaskExecution execution =
                        executionRepository.findForUpdate(productId, taskType).orElse(null);
                if (execution != null) {
                    if (execution.getStatus() == ProductCreationTaskStatus.COMPLETED) return null;
                    if (execution.getStatus() == ProductCreationTaskStatus.PROCESSING
                            && execution.getUpdatedAt() != null
                            && execution.getUpdatedAt().isAfter(now.minus(Duration.ofMinutes(2)))) return null;
                    execution.setStatus(ProductCreationTaskStatus.PROCESSING);
                    execution.setAttempts(execution.getAttempts() + 1);
                    execution.setLastError(null);
                    execution.setUpdatedAt(now);
                    return executionRepository.save(execution).getId();
                }
                return executionRepository
                        .saveAndFlush(ProductCreationTaskExecution.builder()
                                .productId(productId)
                                .taskType(taskType)
                                .status(ProductCreationTaskStatus.PROCESSING)
                                .attempts(1)
                                .updatedAt(now)
                                .build())
                        .getId();
            });
        } catch (DataIntegrityViolationException exception) {
            log.info("Product task {} for {} was claimed concurrently", taskType, productId);
            return null;
        }
    }

    private void update(String executionId, ProductCreationTaskStatus status, String error) {
        transactionTemplate.executeWithoutResult(
                transactionStatus -> executionRepository.findById(executionId).ifPresent(execution -> {
                    execution.setStatus(status);
                    execution.setLastError(abbreviate(error));
                    execution.setUpdatedAt(Instant.now());
                    if (status == ProductCreationTaskStatus.COMPLETED) execution.setCompletedAt(Instant.now());
                    executionRepository.save(execution);
                }));
    }

    private boolean isStillCreating(String productId) {
        return productRepository
                .findById(productId)
                .map(product -> product.getStatus() == ProductStatus.creating)
                .orElse(false);
    }

    private String abbreviate(String error) {
        if (error == null || error.length() <= 2000) return error;
        return error.substring(0, 2000);
    }
}
