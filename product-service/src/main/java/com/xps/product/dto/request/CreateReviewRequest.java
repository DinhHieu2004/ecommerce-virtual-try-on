package com.xps.product.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class CreateReviewRequest {

    @NotBlank(message = "ORDER_ITEM_ID_REQUIRED")
    String orderItemId;

    @NotBlank(message = "PRODUCT_ID_REQUIRED")
    String productId;

    @NotBlank(message = "SHOP_ID_REQUIRED")
    String shopId;

    @NotNull(message = "RATING_REQUIRED")
    @Min(value = 1, message = "RATING_MIN_INVALID")
    @Max(value = 5, message = "RATING_MAX_INVALID")
    Integer rating;

    @Size(max = 1000, message = "COMMENT_TOO_LONG")
    String comment;
}
