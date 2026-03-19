package com.xps.order.mappers;

import org.mapstruct.Mapper;

import com.xps.order.dto.responses.OrderItemResponse;
import com.xps.order.entity.OrderItem;

@Mapper(componentModel = "spring")
public interface OrderItemMapper {

    OrderItemResponse toItemResponse(OrderItem orderItem);
}
