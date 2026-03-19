package com.xps.attributeservice.Mappers;

import com.xps.attributeservice.dto.response.CartItemResponse;
import com.xps.attributeservice.dto.response.CartResponse;
import com.xps.attributeservice.entity.Cart;
import com.xps.attributeservice.entity.CartItem;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring")
public interface CartMapper {

    CartResponse toCartResponse(Cart cart);

    Cart toCart(CartResponse cartResponse);

    // MapStruct will use this to map list of cart items
    CartItemResponse toCartItemResponse(CartItem item);

    CartItem toCartItem(CartItemResponse itemResponse);

    List<CartItemResponse> toCartItemResponses(List<CartItem> items);

    List<CartItem> toCartItems(List<CartItemResponse> items);
}
