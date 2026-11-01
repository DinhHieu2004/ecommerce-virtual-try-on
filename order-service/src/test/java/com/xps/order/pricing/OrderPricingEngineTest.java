package com.xps.order.pricing;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.xps.order.clients.PromotionClient;
import com.xps.order.dto.ApiResponse;
import com.xps.order.dto.response.OrderDiscountQuoteResponse;
import com.xps.order.exception.AppException;
import com.xps.order.exception.ErrorCode;
import com.xps.order.pricing.strategy.DiscountStrategyFactory;

import feign.RetryableException;

class OrderPricingEngineTest {

    private PromotionClient promotionClient;
    private OrderPricingEngine pricingEngine;

    @BeforeEach
    void setUp() {
        promotionClient = mock(PromotionClient.class);
        pricingEngine = new OrderPricingEngine(promotionClient, new DiscountStrategyFactory());
    }

    @Test
    void continuesAtOriginalPriceWhenMarketingIsUnavailableForSiteWideDiscount() {
        when(promotionClient.getActiveSiteWideDiscount()).thenThrow(mock(RetryableException.class));

        OrderPricingResult result = pricingEngine.calculate(new BigDecimal("100000"), "user-1", null);

        assertThat(result.getFinalPrice()).isEqualByComparingTo("100000.00");
        assertThat(result.getTotalDiscountAmount()).isEqualByComparingTo("0.00");
    }

    @Test
    void continuesWithoutVoucherWhenMarketingBecomesUnavailableDuringValidation() {
        when(promotionClient.getActiveSiteWideDiscount())
                .thenReturn(ApiResponse.<OrderDiscountQuoteResponse>builder()
                        .result(null)
                        .build());
        when(promotionClient.validateVoucher(org.mockito.ArgumentMatchers.any()))
                .thenThrow(mock(RetryableException.class));

        OrderPricingResult result = pricingEngine.calculate(new BigDecimal("100000"), "user-1", "SAVE10");

        assertThat(result.getFinalPrice()).isEqualByComparingTo("100000.00");
        assertThat(result.getVoucherDiscountAmount()).isEqualByComparingTo("0.00");
    }

    @Test
    void stillRejectsVoucherWhenMarketingRespondsThatItIsNotApplicable() {
        when(promotionClient.getActiveSiteWideDiscount())
                .thenReturn(ApiResponse.<OrderDiscountQuoteResponse>builder()
                        .result(null)
                        .build());
        when(promotionClient.validateVoucher(org.mockito.ArgumentMatchers.any()))
                .thenReturn(ApiResponse.<OrderDiscountQuoteResponse>builder()
                        .result(OrderDiscountQuoteResponse.builder()
                                .applicable(false)
                                .build())
                        .build());

        assertThatThrownBy(() -> pricingEngine.calculate(new BigDecimal("100000"), "user-1", "INVALID"))
                .isInstanceOf(AppException.class)
                .satisfies(exception -> assertThat(((AppException) exception).getErrorCode())
                        .isEqualTo(ErrorCode.VOUCHER_NOT_APPLICABLE));
    }

    @Test
    void appliesSiteWideDiscountToFullPriceWhenShopPromotionStackingIsAllowed() {
        when(promotionClient.getActiveSiteWideDiscount()).thenReturn(siteWidePercentageQuote(true));

        OrderPricingResult result =
                pricingEngine.calculate(new BigDecimal("90000"), new BigDecimal("40000"), "user-1", null);

        assertThat(result.getSiteWideDiscountAmount()).isEqualByComparingTo("9000.00");
        assertThat(result.getFinalPrice()).isEqualByComparingTo("81000.00");
    }

    @Test
    void excludesShopDiscountedItemsWhenShopPromotionStackingIsBlocked() {
        when(promotionClient.getActiveSiteWideDiscount()).thenReturn(siteWidePercentageQuote(false));

        OrderPricingResult result =
                pricingEngine.calculate(new BigDecimal("90000"), new BigDecimal("40000"), "user-1", null);

        assertThat(result.getSiteWideDiscountAmount()).isEqualByComparingTo("4000.00");
        assertThat(result.getFinalPrice()).isEqualByComparingTo("86000.00");
    }

    private ApiResponse<OrderDiscountQuoteResponse> siteWidePercentageQuote(boolean stackable) {
        return ApiResponse.<OrderDiscountQuoteResponse>builder()
                .result(OrderDiscountQuoteResponse.builder()
                        .discountType("PERCENTAGE")
                        .discountValue(new BigDecimal("10"))
                        .stackableWithShopPromotions(stackable)
                        .applicable(true)
                        .build())
                .build();
    }
}
