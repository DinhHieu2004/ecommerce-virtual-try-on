package com.xps.order.entity;

import jakarta.persistence.Embeddable;

import lombok.*;

@Embeddable
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReceiverInfo {

    String receiverName;
    String phone;

    String detail;
    String ward;
    String district;
    String city;
}
