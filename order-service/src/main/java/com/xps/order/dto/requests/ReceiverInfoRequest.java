package com.xps.order.dto.requests;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ReceiverInfoRequest {
    String receiverName;
    String phone;

    String detail;
    String ward;
    String district;
    String city;
}
