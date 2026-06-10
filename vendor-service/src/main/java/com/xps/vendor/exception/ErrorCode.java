package com.xps.vendor.exception;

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
    ITEM_NOT_FOUND(2006, "Item not found in cart", HttpStatus.BAD_REQUEST),
    PRODUCT_NOT_FOUND(2004, "Product not found", HttpStatus.NOT_FOUND),
    QUANTITY_INVALID(2005, "Quantity must be > 0", HttpStatus.BAD_REQUEST),
    SHOP_NOT_FOUND(3001, "Shop not found", HttpStatus.NOT_FOUND),
    SHOP_ALREADY_EXISTS(3002, "Shop already exists", HttpStatus.BAD_REQUEST);

    ErrorCode(int code, String message, HttpStatusCode statusCode) {
        this.code = code;
        this.message = message;
        this.statusCode = statusCode;
    }

    private final int code;
    private final String message;
    private final HttpStatusCode statusCode;
}
