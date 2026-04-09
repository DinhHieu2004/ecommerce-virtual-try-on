package com.xps.product.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.product.entity.Product;
import com.xps.product.kafka.dto.ReviewCreatedEvent;
import com.xps.product.kafka.dto.ReviewDeletedEvent;
import com.xps.product.kafka.dto.ReviewUpdatedEvent;
import com.xps.product.exception.AppException;
import com.xps.product.exception.ErrorCode;
import com.xps.product.repository.ProductRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductRatingService {

    ProductRepository productRepository;

    @Transactional
    public void applyCreatedReview(ReviewCreatedEvent event) {
        if (event == null || event.productId() == null || event.rating() == null) {
            log.warn("Skip invalid review-created event: {}", event);
            return;
        }

        Product product = getProduct(event.productId());
        int nextCount = safeCount(product) + 1;
        int nextTotal = safeTotal(product) + event.rating();

        updateAggregate(product, nextCount, nextTotal);
        productRepository.save(product);
    }

    @Transactional
    public void applyUpdatedReview(ReviewUpdatedEvent event) {
        if (event == null || event.productId() == null || event.oldRating() == null || event.newRating() == null) {
            log.warn("Skip invalid review-updated event: {}", event);
            return;
        }

        Product product = getProduct(event.productId());
        int nextCount = safeCount(product);
        int nextTotal = safeTotal(product) - event.oldRating() + event.newRating();

        updateAggregate(product, nextCount, Math.max(nextTotal, 0));
        productRepository.save(product);
    }

    @Transactional
    public void applyDeletedReview(ReviewDeletedEvent event) {
        if (event == null || event.productId() == null || event.rating() == null) {
            log.warn("Skip invalid review-deleted event: {}", event);
            return;
        }

        Product product = getProduct(event.productId());
        int nextCount = Math.max(safeCount(product) - 1, 0);
        int nextTotal = Math.max(safeTotal(product) - event.rating(), 0);

        updateAggregate(product, nextCount, nextTotal);
        productRepository.save(product);
    }

    private Product getProduct(String productId) {
        return productRepository.findById(productId).orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));
    }

    private int safeCount(Product product) {
        return product.getRatingCount() == null ? 0 : product.getRatingCount();
    }

    private int safeTotal(Product product) {
        return product.getRatingTotal() == null ? 0 : product.getRatingTotal();
    }

    private void updateAggregate(Product product, int ratingCount, int ratingTotal) {
        product.setRatingCount(ratingCount);
        product.setRatingTotal(ratingTotal);
        product.setRatingAverage(calculateAverage(ratingCount, ratingTotal));
    }

    private BigDecimal calculateAverage(int ratingCount, int ratingTotal) {
        if (ratingCount <= 0 || ratingTotal <= 0) {
            return BigDecimal.ZERO;
        }

        return BigDecimal.valueOf(ratingTotal).divide(BigDecimal.valueOf(ratingCount), 2, RoundingMode.HALF_UP);
    }
}
