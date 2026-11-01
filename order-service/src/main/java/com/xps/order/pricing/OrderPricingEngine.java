package com.xps.order.pricing;

import java.math.BigDecimal;
import java.math.RoundingMode;

import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.xps.order.clients.PromotionClient;
import com.xps.order.dto.request.VoucherValidationRequest;
import com.xps.order.dto.response.OrderDiscountQuoteResponse;
import com.xps.order.exception.AppException;
import com.xps.order.exception.ErrorCode;
import com.xps.order.pricing.strategy.DiscountStrategy;
import com.xps.order.pricing.strategy.DiscountStrategyFactory;

import feign.FeignException;
import feign.RetryableException;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class OrderPricingEngine {
    PromotionClient promotionClient;
    DiscountStrategyFactory discountStrategyFactory;

    public OrderPricingResult calculate(BigDecimal currentPrice, String userId, String voucherCode) {
        return calculate(currentPrice, currentPrice, userId, voucherCode);
    }

    public OrderPricingResult calculate(
            BigDecimal currentPrice, BigDecimal siteWideEligibleAmount, String userId, String voucherCode) {
        BigDecimal basePrice = normalize(currentPrice);
        OrderPricingComponent component = new BaseOrderPricing(basePrice);

        BigDecimal siteWideDiscountAmount = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal voucherDiscountAmount = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        OrderDiscountQuoteResponse siteWideQuote = fetchSiteWideQuote();
        if (siteWideQuote != null && siteWideQuote.isApplicable()) {
            DiscountStrategy strategy = discountStrategyFactory.fromQuote(siteWideQuote);
            BigDecimal eligibleAmount = Boolean.FALSE.equals(siteWideQuote.getStackableWithShopPromotions())
                    ? normalize(siteWideEligibleAmount).min(basePrice)
                    : basePrice;
            component = new SiteWideDiscountDecorator(component, strategy, eligibleAmount);
            BigDecimal afterSiteWide = component.getTotalPrice();
            siteWideDiscountAmount =
                    basePrice.subtract(afterSiteWide).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
            basePrice = afterSiteWide;
        }

        if (StringUtils.hasText(voucherCode)) {
            OrderDiscountQuoteResponse voucherQuote = validateVoucher(userId, voucherCode, basePrice);
            if (voucherQuote != null && !voucherQuote.isApplicable()) {
                throw new AppException(ErrorCode.VOUCHER_NOT_APPLICABLE);
            }

            if (voucherQuote != null) {
                DiscountStrategy strategy = discountStrategyFactory.fromQuote(voucherQuote);
                component = new VoucherDecorator(component, strategy);
                BigDecimal afterVoucher = component.getTotalPrice();
                voucherDiscountAmount =
                        basePrice.subtract(afterVoucher).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
                basePrice = afterVoucher;
            }
        }

        BigDecimal finalPrice = component.getTotalPrice();
        BigDecimal totalDiscountAmount = normalize(currentPrice)
                .subtract(finalPrice)
                .max(BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);

        return OrderPricingResult.builder()
                .basePrice(normalize(currentPrice))
                .siteWideDiscountAmount(siteWideDiscountAmount)
                .voucherDiscountAmount(voucherDiscountAmount)
                .totalDiscountAmount(totalDiscountAmount)
                .finalPrice(finalPrice)
                .component(component)
                .build();
    }

    private OrderDiscountQuoteResponse fetchSiteWideQuote() {
        try {
            var response = promotionClient.getActiveSiteWideDiscount();
            if (response == null) {
                return null;
            }
            return response.getResult();
        } catch (RetryableException exception) {
            log.warn(
                    "Marketing service is unavailable; continuing without a site-wide discount: {}",
                    exception.getMessage());
            return null;
        } catch (FeignException exception) {
            if (isMarketingUnavailable(exception)) {
                log.warn(
                        "Marketing service returned status {}; continuing without a site-wide discount",
                        exception.status());
                return null;
            }
            log.warn("Unable to resolve site-wide discount", exception);
            throw new AppException(ErrorCode.DISCOUNT_SERVICE_FAILED);
        } catch (Exception exception) {
            log.warn("Unable to resolve site-wide discount", exception);
            throw new AppException(ErrorCode.DISCOUNT_SERVICE_FAILED);
        }
    }

    private OrderDiscountQuoteResponse validateVoucher(String userId, String voucherCode, BigDecimal currentPrice) {
        try {
            var response = promotionClient.validateVoucher(VoucherValidationRequest.builder()
                    .userId(userId)
                    .voucherCode(voucherCode)
                    .currentPrice(normalize(currentPrice))
                    .build());

            if (response == null) {
                return null;
            }
            return response.getResult();
        } catch (RetryableException exception) {
            log.warn(
                    "Marketing service is unavailable; continuing without voucher {}: {}",
                    voucherCode,
                    exception.getMessage());
            return null;
        } catch (FeignException exception) {
            if (isMarketingUnavailable(exception)) {
                log.warn(
                        "Marketing service returned status {}; continuing without voucher {}",
                        exception.status(),
                        voucherCode);
                return null;
            }
            log.warn("Unable to validate voucher {}", voucherCode, exception);
            throw new AppException(ErrorCode.DISCOUNT_SERVICE_FAILED);
        } catch (Exception exception) {
            log.warn("Unable to validate voucher {}", voucherCode, exception);
            throw new AppException(ErrorCode.DISCOUNT_SERVICE_FAILED);
        }
    }

    private boolean isMarketingUnavailable(FeignException exception) {
        return exception.status() < 0 || exception.status() >= 500;
    }

    private BigDecimal normalize(BigDecimal value) {
        return value == null
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : value.setScale(2, RoundingMode.HALF_UP);
    }
}
