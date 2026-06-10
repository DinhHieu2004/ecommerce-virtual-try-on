package com.xps.order.dto.responses;

import java.time.Instant;
import java.util.List;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ReturnRequestResponse {
    String returnRequestId;
    String orderId;
    String orderItemId;
    String productId;
    String shopId;
    String requesterId;
    String reason;
    String pickupAddress;
    String bankAccountNumber;
    String bankAccountName;
    String bankName;
    List<String> evidenceUrls;
    String status;
    String reviewNote;
    String refundNote;
    boolean refundCompleted;
    Instant expiryAt;
    Instant createdAt;
    Instant updatedAt;
    Instant approvedAt;
    Instant rejectedAt;
    Instant returningAt;
    Instant refundedAt;
    Instant completedAt;
}
