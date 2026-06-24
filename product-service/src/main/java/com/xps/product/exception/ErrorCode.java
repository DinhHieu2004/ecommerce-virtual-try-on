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
    STOCK_NOT_ENOUGH(2016, "Not enough stock", HttpStatus.BAD_REQUEST);

    ErrorCode(int code, String message, HttpStatusCode statusCode) {
        this.code = code;
        this.message = message;
        this.statusCode = statusCode;
    }

    private final int code;
    private final String message;
    private final HttpStatusCode statusCode;
}
