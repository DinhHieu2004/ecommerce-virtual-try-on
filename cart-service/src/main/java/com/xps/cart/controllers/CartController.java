package com.xps.cart.controllers;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;

import com.xps.cart.dto.ApiResponse;
import com.xps.cart.dto.request.CartItemAddRequest;
import com.xps.cart.dto.request.CartItemRemoveRequest;
import com.xps.cart.dto.request.CartItemUpdateRequest;
import com.xps.cart.dto.response.CartResponse;
import com.xps.cart.services.CartService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class CartController {

    CartService cartService;

    @GetMapping
    ApiResponse<CartResponse> getCartForCurrentUser() {
        return ApiResponse.<CartResponse>builder()
                .result(cartService.getCartForCurrentUser())
                .build();
    }

    @PostMapping("/items")
    ApiResponse<Void> addItemToCart(@Valid @RequestBody CartItemAddRequest request) {
        cartService.addItemToCart(request);
        return ApiResponse.<Void>builder()
                .message("Item added to cart successfully")
                .build();
    }

    @PutMapping("/items")
    ApiResponse<Void> updateItemInCart(@Valid @RequestBody CartItemUpdateRequest request) {
        cartService.updateQuantity(request);
        return ApiResponse.<Void>builder()
                .message("Item updated in cart successfully")
                .build();
    }

    @DeleteMapping("/items")
    ApiResponse<Void> removeItemFromCart(@Valid @RequestBody CartItemRemoveRequest request) {
        cartService.removeItem(request);
        return ApiResponse.<Void>builder()
                .message("Item removed from cart successfully")
                .build();
    }

    @DeleteMapping
    ApiResponse<Void> clearCart() {
        cartService.clearCart();
        return ApiResponse.<Void>builder().message("Cart cleared successfully").build();
    }
}
