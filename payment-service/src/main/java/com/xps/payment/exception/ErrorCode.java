package com.xps.payment.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

import lombok.Getter;

@Getter
public enum ErrorCode {
    UNCATEGORIZED_EXCEPTION(9999, "Uncategorized error", HttpStatus.INTERNAL_SERVER_ERROR),
    INVALID_KEY(1001, "Uncategorized error", HttpStatus.BAD_REQUEST),
    UNAUTHENTICATED(1006, "Unauthenticated", HttpStatus.UNAUTHORIZED),
    UNAUTHORIZED(1007, "You do not have permission", HttpStatus.FORBIDDEN),
    PAYMENT_NOT_FOUND(3001, "payment not found", HttpStatus.NOT_FOUND),
    PAYMENT_ALREADY_PAID(3002, "payment already paid", HttpStatus.BAD_REQUEST),
    PAYMENT_ALREADY_REFUNDED(3003, "payment already refunded", HttpStatus.BAD_REQUEST),
    PAYMENT_INVALID_METHOD(3004, "invalid payment method", HttpStatus.BAD_REQUEST),
    PAYMENT_INVALID_STATUS(3005, "invalid payment status", HttpStatus.BAD_REQUEST),
    PAYMENT_CALLBACK_INVALID(3006, "invalid payment callback", HttpStatus.BAD_REQUEST),
    PAYMENT_AMOUNT_INVALID(3007, "payment amount must be greater than zero", HttpStatus.BAD_REQUEST),
    PAYMENT_ORDER_REQUIRED(3008, "order id is required", HttpStatus.BAD_REQUEST),
    PAYMENT_URL_NOT_AVAILABLE(3009, "payment url is not available", HttpStatus.BAD_REQUEST),
    PAYMENT_REFUND_NOT_ALLOWED(3010, "payment cannot be refunded in the current status", HttpStatus.BAD_REQUEST),
    PAYMENT_ORDER_CONFLICT(3011, "payment request conflicts with the existing order payment", HttpStatus.CONFLICT),
    PAYMENT_ACCESS_DENIED(3012, "payment does not belong to the current user", HttpStatus.FORBIDDEN);

    ErrorCode(int code, String message, HttpStatusCode statusCode) {
        this.code = code;
        this.message = message;
        this.statusCode = statusCode;
    }

    private final int code;
    private final String message;
    private final HttpStatusCode statusCode;
}
