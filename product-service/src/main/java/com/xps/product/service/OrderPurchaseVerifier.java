package com.xps.product.service;

import org.springframework.stereotype.Component;

import com.xps.product.dto.response.PurchaseCheckResponse;
import com.xps.product.exception.AppException;
import com.xps.product.exception.ErrorCode;
import com.xps.product.repository.httpClient.OrderClient;

import feign.FeignException;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class OrderPurchaseVerifier {

    OrderClient orderClient;

    public PurchaseCheckResponse verifyPurchasedItem(String userId, String orderItemId) {
        var response = callPurchaseCheck(userId, orderItemId);
        boolean purchased = response != null
                && response.getResult() != null
                && response.getResult().isPurchased();

        if (!purchased) {
            throw new AppException(ErrorCode.ORDER_ITEM_NOT_PURCHASED);
        }

        return response.getResult();
    }

    private com.xps.product.dto.ApiResponse<PurchaseCheckResponse> callPurchaseCheck(
            String userId, String orderItemId) {
        try {
            return orderClient.hasPurchasedItem(userId, orderItemId);
        } catch (FeignException exception) {
            throw new AppException(ErrorCode.ORDER_SERVICE_UNAVAILABLE);
        }
    }
}
