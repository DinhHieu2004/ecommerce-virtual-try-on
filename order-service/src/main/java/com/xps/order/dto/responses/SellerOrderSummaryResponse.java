package com.xps.order.dto.responses;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import com.xps.order.entity.PaymentMethod;
import com.xps.order.entity.PaymentStatus;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class SellerOrderSummaryResponse {
    String orderId;
    String status;
    String paymentId;
    String paymentUrl;
    PaymentMethod paymentMethod;
    PaymentStatus paymentStatus;
    Instant paymentCompletedAt;
    String paymentTransactionId;
    Instant createdAt;
    Instant completedAt;
    Instant refundedAt;
    boolean refundCompleted;
    String customerName;
    String customerPhone;
    List<OrderItemSummaryResponse> items;
    BigDecimal totalAmount;
    BigDecimal totalPrice;
}
