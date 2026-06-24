package com.xps.order.pricing.strategy;

import java.math.BigDecimal;

import org.springframework.stereotype.Component;

import com.xps.order.dto.response.OrderDiscountQuoteResponse;
import com.xps.order.exception.AppException;
import com.xps.order.exception.ErrorCode;

@Component
public class DiscountStrategyFactory {
    public DiscountStrategy fromQuote(OrderDiscountQuoteResponse quote) {
        if (quote == null || quote.getDiscountType() == null || quote.getDiscountValue() == null) {
            throw new AppException(ErrorCode.INVALID_KEY);
        }

        String type = quote.getDiscountType().trim().toUpperCase();
        BigDecimal value = quote.getDiscountValue();
        return switch (type) {
            case "PERCENTAGE" -> new PercentageDiscountStrategy(value, quote.getMaxDiscountAmount());
            case "FIXED_AMOUNT" -> new FixedAmountDiscountStrategy(value);
            default -> throw new AppException(ErrorCode.INVALID_KEY);
        };
    }
}
