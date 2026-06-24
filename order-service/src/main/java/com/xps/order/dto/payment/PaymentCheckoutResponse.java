package com.xps.order.dto.payment;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class PaymentCheckoutResponse {
    PaymentResponse payment;
    String redirectUrl;
}
