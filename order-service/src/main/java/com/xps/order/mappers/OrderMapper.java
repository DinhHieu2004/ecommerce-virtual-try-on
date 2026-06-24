package com.xps.order.mappers;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

import com.xps.order.dto.requests.OrderRequest;
import com.xps.order.dto.responses.AdminOrderSummaryResponse;
import com.xps.order.dto.responses.OrderResponse;
import com.xps.order.dto.responses.OrderSummaryResponse;
import com.xps.order.dto.responses.SellerOrderSummaryResponse;
import com.xps.order.entity.Order;
import com.xps.order.entity.OrderStatus;

@Mapper(
        componentModel = "spring",
        uses = {OrderItemMapper.class, ReceiverInfoMapper.class})
public interface OrderMapper {

    @Mapping(target = "items", ignore = true)
    Order toEntity(OrderRequest request);

    @Mapping(target = "receiverInfoResponse", source = "receiverInfo")
    @Mapping(target = "status", expression = "java(mapStatus(order.getStatus()))")
    OrderResponse toResponse(Order order);

    @Mapping(target = "status", expression = "java(mapStatus(order.getStatus()))")
    OrderSummaryResponse toSummaryResponse(Order order);

    @Mapping(target = "status", expression = "java(mapStatus(order.getStatus()))")
    @Mapping(target = "customerName", source = "receiverInfo.receiverName")
    @Mapping(target = "customerPhone", source = "receiverInfo.phone")
    SellerOrderSummaryResponse toSellerSummaryResponse(Order order);

    @Mapping(target = "status", expression = "java(mapStatus(order.getStatus()))")
    AdminOrderSummaryResponse toAdminSummaryResponse(Order order);

    @Mapping(target = "items", ignore = true)
    void updateEntityFromRequest(@MappingTarget Order order, OrderRequest request);

    default String mapStatus(OrderStatus status) {
        return status == null ? null : status.name();
    }
}
