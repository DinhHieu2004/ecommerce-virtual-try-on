package com.xps.order.dto.requests;

import java.util.List;

import jakarta.validation.constraints.NotBlank;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ComplaintCreateRequest {

    @NotBlank
    String orderId;

    String orderItemId;

    @NotBlank
    String subject;

    @NotBlank
    String reason;

    String details;

    List<String> evidenceUrls;

    @Builder.Default
    boolean requestRefund = false;
}
