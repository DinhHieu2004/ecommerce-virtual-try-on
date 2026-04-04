package com.xps.review.service;

import org.springframework.stereotype.Component;

import com.xps.review.exception.AppException;
import com.xps.review.exception.ErrorCode;
import com.xps.review.repository.httpclient.OrderClient;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class OrderPurchaseVerifier {

    OrderClient orderClient;

    public void verifyPurchased(String userId, String productId) {
        var response = orderClient.hasPurchased(userId, productId);
        boolean purchased = response != null
                && response.getResult() != null
                && response.getResult().isPurchased();

        if (!purchased) {
            throw new AppException(ErrorCode.PRODUCT_NOT_PURCHASED);
        }
    }
}
