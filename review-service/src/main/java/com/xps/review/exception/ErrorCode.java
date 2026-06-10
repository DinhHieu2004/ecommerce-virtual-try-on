package com.xps.review.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

import lombok.Getter;

@Getter
public enum ErrorCode {
    UNCATEGORIZED_EXCEPTION(9999, "Uncategorized error", HttpStatus.INTERNAL_SERVER_ERROR),
    INVALID_KEY(1001, "Invalid request", HttpStatus.BAD_REQUEST),
    USER_ID_REQUIRED(2001, "User id is required", HttpStatus.BAD_REQUEST),
    PRODUCT_ID_REQUIRED(2002, "Product id is required", HttpStatus.BAD_REQUEST),
    SHOP_ID_REQUIRED(2003, "Shop id is required", HttpStatus.BAD_REQUEST),
    RATING_REQUIRED(2004, "Rating is required", HttpStatus.BAD_REQUEST),
    RATING_MIN_INVALID(2005, "Rating must be at least 1", HttpStatus.BAD_REQUEST),
    RATING_MAX_INVALID(2006, "Rating must be at most 5", HttpStatus.BAD_REQUEST),
    COMMENT_TOO_LONG(2007, "Comment must not exceed 1000 characters", HttpStatus.BAD_REQUEST),
    REVIEW_NOT_FOUND(2008, "Review not found", HttpStatus.NOT_FOUND),
    REVIEW_ALREADY_EXISTS(2009, "Review already exists for this product and user", HttpStatus.CONFLICT),
    REVIEW_OWNERSHIP_MISMATCH(2010, "Review does not belong to the given user", HttpStatus.FORBIDDEN),
    PRODUCT_NOT_PURCHASED(2011, "User has not purchased this product", HttpStatus.BAD_REQUEST),
    ORDER_SERVICE_UNAVAILABLE(2012, "Unable to verify purchase from order service", HttpStatus.BAD_GATEWAY),
    REVIEW_CONFLICT(2013, "Review was modified concurrently. Please retry", HttpStatus.CONFLICT),
    SHOP_ID_MISMATCH(2014, "Shop id does not match the existing review", HttpStatus.BAD_REQUEST),
    PRODUCT_ID_MISMATCH(2015, "Product id does not match the purchased order item", HttpStatus.BAD_REQUEST),
    ORDER_ITEM_NOT_PURCHASED(2016, "User has not purchased this order item", HttpStatus.BAD_REQUEST),
    UNAUTHENTICATED(1002, "unauthenticated", HttpStatus.BAD_REQUEST);
    ErrorCode(int code, String message, HttpStatusCode statusCode) {
        this.code = code;
        this.message = message;
        this.statusCode = statusCode;
    }

    private final int code;
    private final String message;
    private final HttpStatusCode statusCode;
}
