package com.xps.order.mappers;

import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;

import com.xps.order.dto.requests.OrderRequest;
import com.xps.order.dto.responses.OrderResponse;
import com.xps.order.entity.Order;

@Mapper(componentModel = "spring")
public interface OrderMapper {

    Order toEntity(OrderRequest request);

    OrderResponse toResponse(Order order);

    void updateEntityFromRequest(@MappingTarget Order order, OrderRequest request);
}
