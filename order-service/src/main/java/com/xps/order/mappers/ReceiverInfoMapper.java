package com.xps.order.mappers;

import org.mapstruct.Mapper;

import com.xps.order.dto.requests.ReceiverInfoRequest;
import com.xps.order.dto.responses.ReceiverInfoResponse;
import com.xps.order.entity.ReceiverInfo;

@Mapper(componentModel = "spring")
public interface ReceiverInfoMapper {

    ReceiverInfo toReceiverInfo(ReceiverInfoRequest request);

    ReceiverInfoResponse toReceiverInfoResponse(ReceiverInfo receiverInfo);
}
