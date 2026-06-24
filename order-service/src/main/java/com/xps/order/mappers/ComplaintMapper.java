package com.xps.order.mappers;

import java.util.Collections;
import java.util.List;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.xps.order.dto.requests.ComplaintCreateRequest;
import com.xps.order.dto.responses.ComplaintResponse;
import com.xps.order.entity.Complaint;
import com.xps.order.entity.ComplaintStatus;

@Mapper(componentModel = "spring")
public interface ComplaintMapper {

    @Mapping(target = "refundRequested", source = "requestRefund")
    @Mapping(target = "evidenceUrls", expression = "java(normalizeEvidenceUrls(request.getEvidenceUrls()))")
    Complaint toEntity(ComplaintCreateRequest request);

    @Mapping(target = "status", expression = "java(mapStatus(complaint.getStatus()))")
    @Mapping(target = "evidenceUrls", expression = "java(normalizeEvidenceUrls(complaint.getEvidenceUrls()))")
    ComplaintResponse toResponse(Complaint complaint);

    default List<String> normalizeEvidenceUrls(List<String> evidenceUrls) {
        return evidenceUrls == null ? Collections.emptyList() : evidenceUrls;
    }

    default String mapStatus(ComplaintStatus status) {
        return status == null ? null : status.name();
    }
}
