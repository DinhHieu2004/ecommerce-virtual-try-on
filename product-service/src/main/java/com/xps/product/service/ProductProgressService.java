package com.xps.product.service;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.product.entity.Product;
import com.xps.product.entity.ProductProgress;
import com.xps.product.entity.ProductStatus;
import com.xps.product.event.ProductSearchIndexRequestedEvent;
import com.xps.product.exception.AppException;
import com.xps.product.exception.ErrorCode;
import com.xps.product.repository.ProductProgressRepository;
import com.xps.product.repository.ProductRepository;

import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = lombok.AccessLevel.PRIVATE, makeFinal = true)
public class ProductProgressService {

    ProductProgressRepository progressRepository;
    ProductRepository productRepository;
    ApplicationEventPublisher eventPublisher;

    public void initProgress(String productId) {
        if (!progressRepository.existsByProductId(productId)) {
            progressRepository.save(new ProductProgress(productId));
        }
    }

    @Transactional
    public void markAttributesDone(String productId) {
        ProductProgress progress = getProgressForUpdate(productId);
        progress.setAttributesDone(true);
        checkAndFinalize(progress);
    }

    @Transactional
    public void markImagesDone(String productId) {
        ProductProgress progress = getProgressForUpdate(productId);
        progress.setImagesDone(true);
        checkAndFinalize(progress);
    }

    @Transactional
    public void markVariantsDone(String productId) {
        ProductProgress progress = getProgressForUpdate(productId);
        progress.setVariantsDone(true);
        checkAndFinalize(progress);
    }

    @Transactional
    public void markShippingDone(String productId) {
        ProductProgress progress = getProgressForUpdate(productId);
        progress.setShippingDone(true);
        checkAndFinalize(progress);
    }

    @Transactional
    public boolean finalizeIfComplete(String productId) {
        ProductProgress progress =
                progressRepository.findByProductIdForUpdate(productId).orElse(null);
        return progress != null && checkAndFinalize(progress);
    }

    private ProductProgress getProgressForUpdate(String productId) {
        return progressRepository
                .findByProductIdForUpdate(productId)
                .orElseThrow(() -> new AppException(ErrorCode.PROGRESS_NOT_FOUND));
    }

    private boolean checkAndFinalize(ProductProgress progress) {
        boolean complete = progress.isAttributesDone()
                && progress.isImagesDone()
                && progress.isVariantsDone()
                && progress.isShippingDone();
        if (!complete) {
            return false;
        }

        Product product = productRepository
                .findById(progress.getProductId())
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));
        if (product.getStatus() == ProductStatus.creating) {
            product.setStatus(ProductStatus.unused);
            eventPublisher.publishEvent(new ProductSearchIndexRequestedEvent(product.getProductId()));
        }
        return true;
    }
}
