package com.xps.profile.dto.request;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AddressRequest {
    String id;

    String receiverName;
    String phone;

    String detail;

    String ward;
    String district;
    String city;

    boolean isDefault;
}
