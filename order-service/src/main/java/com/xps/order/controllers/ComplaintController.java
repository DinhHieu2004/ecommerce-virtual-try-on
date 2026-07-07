package com.xps.order.controllers;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.xps.order.dto.ApiResponse;
import com.xps.order.dto.requests.ComplaintCreateRequest;
import com.xps.order.dto.requests.ComplaintStatusUpdateRequest;
import com.xps.order.dto.responses.ComplaintResponse;
import com.xps.order.services.ComplaintService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/orders/complaints")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.MODULE, makeFinal = true)
public class ComplaintController {

    ComplaintService complaintService;

    @PostMapping
    public ApiResponse<ComplaintResponse> create(@Valid @RequestBody ComplaintCreateRequest request) {
        return ApiResponse.<ComplaintResponse>builder()
                .result(complaintService.createComplaint(request))
                .build();
    }

    @GetMapping("/my")
    public ApiResponse<List<ComplaintResponse>> getMyComplaints() {
        return ApiResponse.<List<ComplaintResponse>>builder()
                .result(complaintService.getMyComplaints())
                .build();
    }

    @GetMapping("/{id}")
    public ApiResponse<ComplaintResponse> getMyDetail(@PathVariable String id) {
        return ApiResponse.<ComplaintResponse>builder()
                .result(complaintService.getMyComplaintDetail(id))
                .build();
    }

    @PreAuthorize("hasAuthority('COMPLAINT_VIEW')")
    @GetMapping("/admin")
    public ApiResponse<List<ComplaintResponse>> getAdminComplaints(
            @RequestParam(value = "status", required = false) String status) {
        return ApiResponse.<List<ComplaintResponse>>builder()
                .result(complaintService.getAdminComplaints(status))
                .build();
    }

    @PreAuthorize("hasAuthority('COMPLAINT_VIEW')")
    @GetMapping("/admin/{id}")
    public ApiResponse<ComplaintResponse> getAdminDetail(@PathVariable String id) {
        return ApiResponse.<ComplaintResponse>builder()
                .result(complaintService.getAdminComplaintDetail(id))
                .build();
    }

    @PatchMapping("/{id}/admin/status")
    @PreAuthorize("hasAuthority('COMPLAINT_RESOLVE')")
    public ApiResponse<ComplaintResponse> updateStatus(
            @PathVariable String id, @Valid @RequestBody ComplaintStatusUpdateRequest request) {
        return ApiResponse.<ComplaintResponse>builder()
                .result(complaintService.updateComplaintStatus(id, request))
                .build();
    }

    @PatchMapping("/{id}/admin/respond")
    @PreAuthorize("hasAuthority('COMPLAINT_REPLY')")
    public ApiResponse<ComplaintResponse> respond(
            @PathVariable String id, @Valid @RequestBody ComplaintStatusUpdateRequest request) {
        return ApiResponse.<ComplaintResponse>builder()
                .result(complaintService.updateComplaintStatus(id, request))
                .build();
    }
}
