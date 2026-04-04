package com.xps.order.dto.responses;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ReceiverInfoResponse {
    String receiverName;
    String phone;

    String detail;
    String ward;
    String district;
    String city;
}
