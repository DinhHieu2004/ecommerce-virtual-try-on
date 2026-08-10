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
    INVALID_ORDER_STATUS(3004, "invalid order status", HttpStatus.BAD_REQUEST),
    SHOP_NOT_FOUND(3005, "shop not found", HttpStatus.NOT_FOUND),
    SELLER_ORDER_ACCESS_DENIED(3006, "you do not have access to this seller order", HttpStatus.FORBIDDEN),
    INVALID_ORDER_STATUS_TRANSITION(3007, "invalid order status transition", HttpStatus.BAD_REQUEST),
    ORDER_NOT_SHIPPING(3008, "order must be shipping before buyer confirmation", HttpStatus.BAD_REQUEST),
    RETURN_REQUEST_NOT_FOUND(4001, "return request not found", HttpStatus.NOT_FOUND),
    RETURN_REQUEST_NOT_ELIGIBLE(4002, "return request is not eligible", HttpStatus.BAD_REQUEST),
    RETURN_REQUEST_ACCESS_DENIED(4003, "you do not have access to this return request", HttpStatus.FORBIDDEN),
    RETURN_REQUEST_INVALID_TRANSITION(4004, "invalid return request transition", HttpStatus.BAD_REQUEST),
    COMPLAINT_NOT_FOUND(4011, "complaint not found", HttpStatus.NOT_FOUND),
    COMPLAINT_ACCESS_DENIED(4012, "you do not have access to this complaint", HttpStatus.FORBIDDEN),
    COMPLAINT_INVALID_TRANSITION(4013, "invalid complaint transition", HttpStatus.BAD_REQUEST),
    ORDER_ITEM_NOT_FOUND(4020, "order item not found", HttpStatus.NOT_FOUND),
    ORDER_NOT_COMPLETED(4021, "order must be delivered before creating return request", HttpStatus.BAD_REQUEST),
    RETURN_WINDOW_EXPIRED(4022, "return window has expired", HttpStatus.BAD_REQUEST),
    CHECKOUT_STOCK_NOT_ENOUGH(4030, "not enough stock for checkout", HttpStatus.BAD_REQUEST),
    CHECKOUT_PAYMENT_FAILED(4031, "payment service failed during checkout", HttpStatus.BAD_GATEWAY),
    VOUCHER_NOT_APPLICABLE(4032, "voucher is not applicable for this order", HttpStatus.BAD_REQUEST),
    DISCOUNT_SERVICE_FAILED(4033, "discount service failed", HttpStatus.BAD_GATEWAY),
    PAYMENT_EVENT_MISMATCH(4034, "payment event does not match the order", HttpStatus.CONFLICT),
    ORDER_UPDATE_NOT_ALLOWED(4035, "order can no longer be edited", HttpStatus.CONFLICT),
    ORDER_ARCHIVE_NOT_ALLOWED(4036, "only terminal orders can be archived", HttpStatus.CONFLICT),
    ORDER_ITEM_INVALID(4037, "order item is invalid", HttpStatus.BAD_REQUEST),
    PRODUCT_DATA_UNAVAILABLE(4038, "authoritative product data is unavailable", HttpStatus.BAD_GATEWAY),
    CHECKOUT_IDEMPOTENCY_KEY_REQUIRED(4039, "checkout idempotency key is required", HttpStatus.BAD_REQUEST),
    CHECKOUT_IDEMPOTENCY_CONFLICT(
            4040, "checkout key belongs to an incomplete or failed checkout", HttpStatus.CONFLICT);

    ErrorCode(int code, String message, HttpStatusCode statusCode) {
        this.code = code;
        this.message = message;
        this.statusCode = statusCode;
    }

    private final int code;
    private final String message;
    private final HttpStatusCode statusCode;
}
