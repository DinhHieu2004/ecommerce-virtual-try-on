package com.xps.marketing.exception;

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
    PROMOTION_NOT_FOUND(3001, "Promotion not found", HttpStatus.NOT_FOUND),
    PROMOTION_ITEM_NOT_FOUND(3002, "Promotion item not found", HttpStatus.NOT_FOUND),
    INVALID_PROMOTION_TIME_RANGE(3003, "Promotion start time must be before end time", HttpStatus.BAD_REQUEST),
    FLASH_SALE_STOCK_REQUIRED(3004, "Flash sale item must define stockLimit > 0", HttpStatus.BAD_REQUEST),
    FLASH_SALE_NOT_ACTIVE(3005, "Flash sale is not active", HttpStatus.BAD_REQUEST),
    FLASH_SALE_USER_LIMIT_EXCEEDED(3006, "Flash sale per-user limit exceeded", HttpStatus.BAD_REQUEST),
    FLASH_SALE_SOLD_OUT(3007, "Flash sale sold out", HttpStatus.BAD_REQUEST),
    FLASH_SALE_PURCHASE_NOT_FOUND(3008, "Flash sale purchase not found", HttpStatus.NOT_FOUND),
    REDIS_OPERATION_FAILED(3009, "Redis operation failed", HttpStatus.INTERNAL_SERVER_ERROR),
    VOUCHER_NOT_FOUND(3010, "Voucher not found", HttpStatus.NOT_FOUND),
    INVALID_VOUCHER_TIME_RANGE(3011, "Voucher start time must be before end time", HttpStatus.BAD_REQUEST),
    VOUCHER_CODE_ALREADY_EXISTS(3012, "Voucher code already exists", HttpStatus.BAD_REQUEST),
    DISCOUNT_NOT_FOUND(3020, "Discount not found", HttpStatus.NOT_FOUND),
    INVALID_DISCOUNT_TIME_RANGE(3021, "Discount start time must be before end time", HttpStatus.BAD_REQUEST),
    DISCOUNT_CODE_ALREADY_EXISTS(3022, "Discount code already exists", HttpStatus.BAD_REQUEST),
    VOUCHER_USAGE_LIMIT_EXCEEDED(3030, "Voucher usage limit exceeded", HttpStatus.BAD_REQUEST),
    VOUCHER_PER_USER_LIMIT_EXCEEDED(3031, "Voucher per-user limit exceeded", HttpStatus.BAD_REQUEST),
    COLLECTION_NOT_FOUND(3040, "Collection not found", HttpStatus.NOT_FOUND),
    COLLECTION_ITEM_NOT_FOUND(3041, "Collection item not found", HttpStatus.NOT_FOUND),
    SHOP_ID_REQUIRED(3042, "Shop id is required", HttpStatus.BAD_REQUEST),
    FILE_UPLOAD_FAILED(3043, "File upload failed", HttpStatus.BAD_REQUEST),
    VOUCHER_USAGE_CONFLICT(3044, "voucher usage conflicts with the existing order usage", HttpStatus.CONFLICT),
    FLASH_SALE_IDEMPOTENCY_CONFLICT(3045, "idempotency key belongs to another purchase", HttpStatus.CONFLICT);

    ErrorCode(int code, String message, HttpStatusCode statusCode) {
        this.code = code;
        this.message = message;
        this.statusCode = statusCode;
    }

    private final int code;
    private final String message;
    private final HttpStatusCode statusCode;
}
