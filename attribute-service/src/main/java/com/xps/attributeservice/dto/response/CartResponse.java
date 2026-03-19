package com.xps.attributeservice.dto.response;

import com.xps.attributeservice.dto.response.CartItemResponse;
import com.xps.attributeservice.dto.response.CartStatusResponse;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class CartResponse {
    String cartId;
    String userId;
    CartStatusResponse status;
    List<CartItemResponse> items;
}
