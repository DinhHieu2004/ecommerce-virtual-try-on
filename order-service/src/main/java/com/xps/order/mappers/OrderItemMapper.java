package com.xps.order.mappers;

import java.math.BigDecimal;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.xps.order.dto.responses.OrderItemResponse;
import com.xps.order.dto.responses.OrderItemSummaryResponse;
import com.xps.order.entity.OrderItem;

@Mapper(componentModel = "spring")
public interface OrderItemMapper {

    OrderItemResponse toItemResponse(OrderItem orderItem);

    @Mapping(target = "finalPrice", expression = "java(resolveFinalPrice(orderItem))")
    OrderItemSummaryResponse toSummaryResponse(OrderItem orderItem);

    default BigDecimal resolveFinalPrice(OrderItem orderItem) {
        if (orderItem == null) {
            return null;
        }

        BigDecimal finalPrice = orderItem.getFinalPrice();
        if (finalPrice != null) {
            return finalPrice;
        }

        finalPrice = orderItem.getSubtotal();
        if (finalPrice != null) {
            return finalPrice;
        }

        if (orderItem.getUnitPrice() != null && orderItem.getQuantity() != null) {
            return orderItem.getUnitPrice().multiply(BigDecimal.valueOf(orderItem.getQuantity()));
        }

        return null;
    }
}
