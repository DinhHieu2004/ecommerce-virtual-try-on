package com.xps.product.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

import lombok.Getter;

@Getter
public enum ErrorCode {
    UNCATEGORIZED_EXCEPTION(9999, "Uncategorized error", HttpStatus.INTERNAL_SERVER_ERROR),
    INVALID_KEY(1001, "Uncategorized error", HttpStatus.BAD_REQUEST),
    UNAUTHENTICATED(1006, "Unauthenticated", HttpStatus.UNAUTHORIZED),
    UNAUTHORIZED(1007, "You do not have permission", HttpStatus.FORBIDDEN),
    CANNOT_SEND_EMAIL(1008, "Cannot send email", HttpStatus.BAD_REQUEST),
    SKU_ALREADY_EXISTS(2001, "SKU already exists", HttpStatus.BAD_REQUEST),
    LOAD_IMAGE_FAILED(2002, "Load image failed", HttpStatus.BAD_REQUEST),
    UPLOAD_IMAGE_FAILED(2003, "Upload image failed", HttpStatus.BAD_REQUEST),
    PRODUCT_NOT_FOUND(2004, "Product not found", HttpStatus.NOT_FOUND),
    PROGRESS_NOT_FOUND(2005, "Product progress not found", HttpStatus.NOT_FOUND),
    CATEGORY_NOT_FOUND(2006, "Category not found", HttpStatus.NOT_FOUND),
    CATEGORY_ALREADY_EXISTS(2007, "Category already exists", HttpStatus.BAD_REQUEST),
    CATEGORY_HAS_PRODUCTS(2008, "Category is in use by products", HttpStatus.BAD_REQUEST),
    CATEGORY_HAS_CHILDREN(2009, "Category has child categories", HttpStatus.BAD_REQUEST),
    INVALID_IMAGE_UPLOAD(2010, "Invalid image upload", HttpStatus.BAD_REQUEST),
    PRODUCT_IMAGE_INVALID(2011, "Invalid product image", HttpStatus.BAD_REQUEST),
    UNSUPPORTED_CATEGORY(2012, "Unsupported category", HttpStatus.BAD_REQUEST),
    EXTERNAL_AI_TIMEOUT(2013, "External AI API timeout", HttpStatus.GATEWAY_TIMEOUT),
    EXTERNAL_AI_ERROR(2014, "External AI API error", HttpStatus.INTERNAL_SERVER_ERROR),
    VARIANT_NOT_FOUND(2015, "Variant not found", HttpStatus.NOT_FOUND),
    STOCK_NOT_ENOUGH(2016, "Not enough stock", HttpStatus.BAD_REQUEST),
    ORDER_ITEM_ID_REQUIRED(2017, "Order item id is required", HttpStatus.BAD_REQUEST),
    RATING_REQUIRED(2018, "Rating is required", HttpStatus.BAD_REQUEST),
    RATING_MIN_INVALID(2019, "Rating must be at least 1", HttpStatus.BAD_REQUEST),
    RATING_MAX_INVALID(2020, "Rating must be at most 5", HttpStatus.BAD_REQUEST),
    COMMENT_TOO_LONG(2021, "Comment must not exceed 1000 characters", HttpStatus.BAD_REQUEST),
    REVIEW_NOT_FOUND(2022, "Review not found", HttpStatus.NOT_FOUND),
    REVIEW_ALREADY_EXISTS(2023, "Review already exists for this order item", HttpStatus.CONFLICT),
    REVIEW_OWNERSHIP_MISMATCH(2024, "Review does not belong to the given user", HttpStatus.FORBIDDEN),
    ORDER_SERVICE_UNAVAILABLE(2025, "Unable to verify purchase from order service", HttpStatus.BAD_GATEWAY),
    REVIEW_CONFLICT(2026, "Review was modified concurrently. Please retry", HttpStatus.CONFLICT),
    SHOP_ID_REQUIRED(2027, "Shop id is required", HttpStatus.BAD_REQUEST),
    SHOP_ID_MISMATCH(2028, "Shop id does not match the existing review", HttpStatus.BAD_REQUEST),
    PRODUCT_ID_MISMATCH(2029, "Product id does not match the purchased order item", HttpStatus.BAD_REQUEST),
    ORDER_ITEM_NOT_PURCHASED(2030, "User has not purchased this order item", HttpStatus.BAD_REQUEST),
    PRODUCT_ID_REQUIRED(2031, "Product id is required", HttpStatus.BAD_REQUEST),
    STOCK_RESERVATION_ID_REQUIRED(2032, "Stock reservation id is required", HttpStatus.BAD_REQUEST),
    STOCK_ITEMS_REQUIRED(2033, "At least one stock item is required", HttpStatus.BAD_REQUEST),
    STOCK_QUANTITY_INVALID(2034, "Stock quantity must be greater than zero", HttpStatus.BAD_REQUEST),
    STOCK_RESERVATION_CONFLICT(2035, "Stock reservation conflicts with an existing request", HttpStatus.CONFLICT);

    ErrorCode(int code, String message, HttpStatusCode statusCode) {
        this.code = code;
        this.message = message;
        this.statusCode = statusCode;
    }

    private final int code;
    private final String message;
    private final HttpStatusCode statusCode;
}
