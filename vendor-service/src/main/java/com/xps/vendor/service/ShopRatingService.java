package com.xps.vendor.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.vendor.entity.Shop;
import com.xps.vendor.exception.AppException;
import com.xps.vendor.exception.ErrorCode;
import com.xps.vendor.repository.ShopRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ShopRatingService {

    ShopRepository shopRepository;

    @Transactional
    public void applyCreatedReview(String shopId, Integer rating) {
        if (!isValid(shopId, rating)) {
            log.warn("Skip invalid shop review-created payload: shopId={}, rating={}", shopId, rating);
            return;
        }

        updateAggregate(getShop(shopId), 1, rating);
    }

    @Transactional
    public void applyUpdatedReview(String shopId, Integer oldRating, Integer newRating) {
        if (!isValid(shopId, oldRating) || newRating == null) {
            log.warn(
                    "Skip invalid shop review-updated payload: shopId={}, oldRating={}, newRating={}",
                    shopId,
                    oldRating,
                    newRating);
            return;
        }

        updateAggregate(getShop(shopId), 0, newRating - oldRating);
    }

    @Transactional
    public void applyDeletedReview(String shopId, Integer rating) {
        if (!isValid(shopId, rating)) {
            log.warn("Skip invalid shop review-deleted payload: shopId={}, rating={}", shopId, rating);
            return;
        }

        updateAggregate(getShop(shopId), -1, -rating);
    }

    private boolean isValid(String shopId, Integer rating) {
        return shopId != null && !shopId.isBlank() && rating != null;
    }

    private Shop getShop(String shopId) {
        return shopRepository.findById(shopId).orElseThrow(() -> new AppException(ErrorCode.SHOP_NOT_FOUND));
    }

    private void updateAggregate(Shop shop, int countDelta, int totalDelta) {
        int nextCount = Math.max(safeCount(shop) + countDelta, 0);
        int nextTotal = Math.max(safeTotal(shop) + totalDelta, 0);

        shop.setRatingCount(nextCount);
        shop.setRatingTotal(nextTotal);
        shop.setRatingAverage(calculateAverage(nextCount, nextTotal));
        shopRepository.save(shop);
    }

    private int safeCount(Shop shop) {
        return shop.getRatingCount() == null ? 0 : shop.getRatingCount();
    }

    private int safeTotal(Shop shop) {
        return shop.getRatingTotal() == null ? 0 : shop.getRatingTotal();
    }

    private BigDecimal calculateAverage(int ratingCount, int ratingTotal) {
        if (ratingCount <= 0 || ratingTotal <= 0) {
            return BigDecimal.ZERO;
        }

        return BigDecimal.valueOf(ratingTotal).divide(BigDecimal.valueOf(ratingCount), 2, RoundingMode.HALF_UP);
    }
}
