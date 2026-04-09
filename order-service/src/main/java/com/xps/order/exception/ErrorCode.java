package com.xps.order.exception;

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
    ORDER_NOT_EXISTED(2006, "Order not exits", HttpStatus.BAD_REQUEST),
    ORDER_NOT_FOUND(2007, "Order not found", HttpStatus.BAD_REQUEST),
    ADDRESS_IS_NULL(2008, "Receiver info is required", HttpStatus.BAD_REQUEST),
    ORDER_ITEMS_EMPTY(2009, "items no empty", HttpStatus.BAD_REQUEST),
    SHOP_ID_REQUIRED(3001, "shop id is null", HttpStatus.BAD_REQUEST),
    PRICE_NOT_FOUND(3002, "price not found", HttpStatus.BAD_REQUEST),
    NO_ORDER_ACCESS(3003, "you do not have access to the order", HttpStatus.FORBIDDEN),
    INVALID_ORDER_STATUS(3004, "invalid order status", HttpStatus.BAD_REQUEST);

    ErrorCode(int code, String message, HttpStatusCode statusCode) {
        this.code = code;
        this.message = message;
        this.statusCode = statusCode;
    }

    private final int code;
    private final String message;
    private final HttpStatusCode statusCode;
}
