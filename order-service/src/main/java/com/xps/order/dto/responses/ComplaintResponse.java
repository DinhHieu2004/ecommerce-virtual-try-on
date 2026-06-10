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
public class ComplaintResponse {
    String complaintId;
    String orderId;
    String orderItemId;
    String productId;
    String shopId;
    String requesterId;
    String subject;
    String reason;
    String details;
    List<String> evidenceUrls;
    String status;
    String resolutionNote;
    boolean refundRequested;
    boolean refundCompleted;
    Instant createdAt;
    Instant updatedAt;
    Instant investigatedAt;
    Instant resolvedAt;
    Instant rejectedAt;
}
