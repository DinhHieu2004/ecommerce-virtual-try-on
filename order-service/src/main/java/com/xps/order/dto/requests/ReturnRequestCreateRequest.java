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
public class ReturnRequestCreateRequest {

    @NotBlank
    String orderId;

    @NotBlank
    String orderItemId;

    @NotBlank
    String reason;

    @NotBlank
    String pickupAddress;

    @NotBlank
    String bankAccountNumber;

    @NotBlank
    String bankAccountName;

    @NotBlank
    String bankName;

    List<String> evidenceUrls;
}
