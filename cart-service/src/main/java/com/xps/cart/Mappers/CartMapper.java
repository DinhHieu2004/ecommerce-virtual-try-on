package com.xps.cart.Mappers;

import java.util.List;

import org.mapstruct.Mapper;

import com.xps.cart.dto.response.CartItemResponse;
import com.xps.cart.dto.response.CartResponse;
import com.xps.cart.entity.Cart;
import com.xps.cart.entity.CartItem;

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
