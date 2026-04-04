package com.xps.order.dto.requests;

import java.util.List;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class OrderRequest {

    List<OrderItemRequest> items;
    ReceiverInfoRequest receiverInfo;
}
