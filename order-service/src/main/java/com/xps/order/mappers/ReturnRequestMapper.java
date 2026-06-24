package com.xps.order.mappers;

import java.util.Collections;
import java.util.List;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.xps.order.dto.requests.ReturnRequestCreateRequest;
import com.xps.order.dto.responses.ReturnRequestResponse;
import com.xps.order.entity.ReturnRequest;
import com.xps.order.entity.ReturnRequestStatus;

@Mapper(componentModel = "spring")
public interface ReturnRequestMapper {

    @Mapping(target = "evidenceUrls", expression = "java(normalizeEvidenceUrls(request.getEvidenceUrls()))")
    ReturnRequest toEntity(ReturnRequestCreateRequest request);

    @Mapping(target = "status", expression = "java(mapStatus(returnRequest.getStatus()))")
    @Mapping(target = "evidenceUrls", expression = "java(normalizeEvidenceUrls(returnRequest.getEvidenceUrls()))")
    ReturnRequestResponse toResponse(ReturnRequest returnRequest);

    default List<String> normalizeEvidenceUrls(List<String> evidenceUrls) {
        return evidenceUrls == null ? Collections.emptyList() : evidenceUrls;
    }

    default String mapStatus(ReturnRequestStatus status) {
        return status == null ? null : status.name();
    }
}
