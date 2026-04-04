package com.xps.profile.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AddressResponse {
    String id;
    String userId;
    String receiverName;
    String phone;

    String detail;

    String ward;
    String district;
    String city;

    boolean isDefault;
}
