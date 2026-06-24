package com.xps.order.mappers;

import java.math.BigDecimal;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.xps.order.dto.request.PromotionPricingRequest;
import com.xps.order.dto.response.PromotionPricingResponse;
import com.xps.order.entity.VariantPromotionMirror;

@Mapper(componentModel = "spring")
public interface PromotionPricingMapper {

    @Mapping(target = "productId", source = "request.productId")
    @Mapping(target = "variantId", source = "request.variantId")
    @Mapping(target = "unitPrice", source = "unitPrice")
    PromotionPricingRequest.Item toRequestItem(
            com.xps.order.dto.requests.OrderItemRequest request, BigDecimal unitPrice);

    @Mapping(target = "promotionId", source = "mirror.promotionId")
    @Mapping(target = "promotionItemId", source = "mirror.promotionItemId")
    @Mapping(target = "promotionType", source = "mirror.promotionType")
    @Mapping(target = "discountType", source = "mirror.discountType")
    @Mapping(target = "discountValue", source = "mirror.discountValue")
    @Mapping(target = "finalUnitPrice", expression = "java(resolveFinalUnitPrice(item, mirror))")
    @Mapping(target = "discountPerUnit", expression = "java(resolveDiscountPerUnit(item, mirror))")
    @Mapping(target = "lineTotalBeforeDiscount", expression = "java(resolveLineTotal(item, item.getUnitPrice()))")
    @Mapping(
            target = "lineTotalAfterDiscount",
            expression = "java(resolveLineTotal(item, resolveFinalUnitPrice(item, mirror)))")
    @Mapping(target = "startTime", source = "mirror.startTime")
    @Mapping(target = "endTime", source = "mirror.endTime")
    @Mapping(target = "status", source = "mirror.status")
    @Mapping(target = "stockLimit", source = "mirror.stockLimit")
    @Mapping(target = "availableStock", source = "mirror.availableStock")
    @Mapping(target = "perUserLimit", source = "mirror.perUserLimit")
    @Mapping(target = "productId", source = "item.productId")
    @Mapping(target = "variantId", source = "item.variantId")
    PromotionPricingResponse.ItemPricing toItemPricing(
            PromotionPricingRequest.Item item, VariantPromotionMirror mirror);

    default BigDecimal resolveFinalUnitPrice(PromotionPricingRequest.Item item, VariantPromotionMirror mirror) {
        if (mirror != null && mirror.getPromotionalPrice() != null) {
            return mirror.getPromotionalPrice();
        }
        return item != null ? item.getUnitPrice() : null;
    }

    default BigDecimal resolveDiscountPerUnit(PromotionPricingRequest.Item item, VariantPromotionMirror mirror) {
        BigDecimal unitPrice = item != null ? item.getUnitPrice() : null;
        BigDecimal finalUnitPrice = resolveFinalUnitPrice(item, mirror);
        if (unitPrice == null || finalUnitPrice == null) {
            return null;
        }
        return unitPrice.subtract(finalUnitPrice).max(BigDecimal.ZERO);
    }

    default BigDecimal resolveLineTotal(PromotionPricingRequest.Item item, BigDecimal unitPrice) {
        if (item == null || unitPrice == null || item.getQuantity() == null) {
            return null;
        }
        return unitPrice.multiply(BigDecimal.valueOf(item.getQuantity()));
    }
}
