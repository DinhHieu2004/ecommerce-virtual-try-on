package com.xps.review.service;

import org.springframework.stereotype.Component;

import com.xps.review.dto.response.PurchaseCheckResponse;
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

    public PurchaseCheckResponse verifyPurchasedItem(String userId, String orderItemId) {
        var response = orderClient.hasPurchasedItem(userId, orderItemId);
        boolean purchased = response != null
                && response.getResult() != null
                && response.getResult().isPurchased();

        if (!purchased) {
            throw new AppException(ErrorCode.ORDER_ITEM_NOT_PURCHASED);
        }

        return response.getResult();
    }
}
