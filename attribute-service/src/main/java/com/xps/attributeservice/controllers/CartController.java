package com.xps.attributeservice.controllers;

import com.xps.attributeservice.dto.ApiResponse;
import com.xps.attributeservice.dto.request.CartItemAddRequest;
import com.xps.attributeservice.dto.request.CartItemRemoveRequest;
import com.xps.attributeservice.dto.request.CartItemUpdateRequest;
import com.xps.attributeservice.dto.response.CartResponse;
import com.xps.attributeservice.services.CartService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.web.bind.annotation.*;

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
    @GetMapping("/get")
    ApiResponse<CartResponse> getCartForCurrentUse1r() {
        return ApiResponse.<CartResponse>builder()
                .result(null)
                .message("test")
                .build();
    }

    @PostMapping("/items")
    ApiResponse<Void> addItemToCart(@RequestBody CartItemAddRequest request) {
        cartService.addItemToCart(request);
        return ApiResponse.<Void>builder()
                .message("Item added to cart successfully")
                .build();
    }

    @PutMapping("/items")
    ApiResponse<Void> updateItemInCart(@RequestBody CartItemUpdateRequest request) {
        cartService.updateQuantity(request);
        return ApiResponse.<Void>builder()
                .message("Item updated in cart successfully")
                .build();
    }

    @DeleteMapping("/items")
    ApiResponse<Void> removeItemFromCart(@RequestBody CartItemRemoveRequest request) {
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
