package com.xps.order.dto.requests;

import jakarta.validation.constraints.NotBlank;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ComplaintStatusUpdateRequest {

    @NotBlank
    String status;

    String note;

    @Builder.Default
    boolean refundCompleted = false;
}
