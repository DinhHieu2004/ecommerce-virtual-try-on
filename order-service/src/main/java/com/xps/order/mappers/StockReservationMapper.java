package com.xps.order.mappers;

import java.util.List;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.xps.order.dto.requests.StockReservationRequest;
import com.xps.order.entity.OrderItem;

@Mapper(componentModel = "spring")
public interface StockReservationMapper {

    @Mapping(target = "variantId", source = "variantInfo")
    StockReservationRequest.Item toItem(OrderItem item);

    List<StockReservationRequest.Item> toItems(List<OrderItem> items);

    default StockReservationRequest toRequest(String reservationId, List<OrderItem> items) {
        return StockReservationRequest.builder()
                .reservationId(reservationId)
                .items(toItems(items))
                .build();
    }
}
