package com.xps.order.services;

import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

import jakarta.transaction.Transactional;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.order.clients.VendorClient;
import com.xps.order.dto.requests.ComplaintCreateRequest;
import com.xps.order.dto.requests.ComplaintStatusUpdateRequest;
import com.xps.order.dto.responses.ComplaintResponse;
import com.xps.order.entity.Complaint;
import com.xps.order.entity.ComplaintStatus;
import com.xps.order.entity.Order;
import com.xps.order.entity.OrderItem;
import com.xps.order.entity.OrderStatus;
import com.xps.order.entity.OutboxEvent;
import com.xps.order.exception.AppException;
import com.xps.order.exception.ErrorCode;
import com.xps.order.kafka.dto.OrderIssueEvent;
import com.xps.order.mappers.ComplaintMapper;
import com.xps.order.repositories.ComplaintRepository;
import com.xps.order.repositories.OrderRepository;
import com.xps.order.repositories.OutboxEventRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class ComplaintService {

    OrderRepository orderRepository;
    ComplaintRepository complaintRepository;
    OutboxEventRepository outboxEventRepository;
    ObjectMapper objectMapper;
    VendorClient vendorClient;
    ComplaintMapper complaintMapper;

    @Transactional
    public ComplaintResponse createComplaint(ComplaintCreateRequest request) {
        String userId = getMyUserId();
        Order order = orderRepository
                .findByOrderIdAndUserIdWithItems(request.getOrderId(), userId)
                .orElseThrow(() -> new AppException(ErrorCode.NO_ORDER_ACCESS));

        OrderItem orderItem = null;
        if (request.getOrderItemId() != null && !request.getOrderItemId().isBlank()) {
            orderItem = findOrderItem(order, request.getOrderItemId());
        }

        Complaint complaint = complaintMapper.toEntity(request);
        complaint.setOrderId(order.getOrderId());
        complaint.setOrderItemId(orderItem != null ? orderItem.getOrderItemId() : null);
        complaint.setProductId(orderItem != null ? orderItem.getProductId() : null);
        complaint.setShopId(orderItem != null ? orderItem.getShopId() : null);
        complaint.setRequesterId(userId);
        complaint.setStatus(ComplaintStatus.OPEN);
        complaint.setRefundCompleted(false);
        complaint.setCreatedAt(Instant.now());
        complaint.setUpdatedAt(Instant.now());

        complaint = complaintRepository.save(complaint);
        publishEvent("ComplaintCreated", complaint, null);
        return complaintMapper.toResponse(complaint);
    }

    public List<ComplaintResponse> getMyComplaints() {
        String userId = getMyUserId();
        return complaintRepository.findByRequesterIdOrderByCreatedAtDesc(userId).stream()
                .map(complaintMapper::toResponse)
                .toList();
    }

    public List<ComplaintResponse> getAdminComplaints(String status) {
        if (status == null || status.isBlank()) {
            return complaintRepository.findAllByOrderByCreatedAtDesc().stream()
                    .map(complaintMapper::toResponse)
                    .toList();
        }

        try {
            ComplaintStatus complaintStatus = ComplaintStatus.valueOf(status.toUpperCase(Locale.ROOT));
            return complaintRepository.findByStatusOrderByCreatedAtDesc(complaintStatus).stream()
                    .map(complaintMapper::toResponse)
                    .toList();
        } catch (IllegalArgumentException exception) {
            throw new AppException(ErrorCode.COMPLAINT_INVALID_TRANSITION);
        }
    }

    @Transactional
    public ComplaintResponse updateComplaintStatus(String complaintId, ComplaintStatusUpdateRequest request) {
        Complaint complaint = complaintRepository
                .findById(complaintId)
                .orElseThrow(() -> new AppException(ErrorCode.COMPLAINT_NOT_FOUND));

        ComplaintStatus nextStatus = parseStatus(request.getStatus());
        if (!isValidTransition(complaint.getStatus(), nextStatus)) {
            throw new AppException(ErrorCode.COMPLAINT_INVALID_TRANSITION);
        }

        complaint.setResolutionNote(request.getNote());
        complaint.setUpdatedAt(Instant.now());

        if (nextStatus == ComplaintStatus.INVESTIGATING) {
            complaint.setInvestigatedAt(Instant.now());
            complaint.setStatus(nextStatus);
            complaint = complaintRepository.save(complaint);
            return complaintMapper.toResponse(complaint);
        }

        if (nextStatus == ComplaintStatus.RESOLVED) {
            complaint.setStatus(nextStatus);
            complaint.setResolvedAt(Instant.now());
            complaint.setRefundCompleted(request.isRefundCompleted());
            complaint = complaintRepository.save(complaint);
            publishEvent("ComplaintResolved", complaint, request.getNote());

            if (request.isRefundCompleted()) {
                markOrderRefunded(complaint.getOrderId());
                publishRefundCompletedEvent(complaint);
            }
            return complaintMapper.toResponse(complaint);
        }

        complaint.setStatus(ComplaintStatus.REJECTED);
        complaint.setRejectedAt(Instant.now());
        complaint = complaintRepository.save(complaint);
        return complaintMapper.toResponse(complaint);
    }

    public ComplaintResponse getMyComplaintDetail(String complaintId) {
        String userId = getMyUserId();
        Complaint complaint = complaintRepository
                .findByComplaintIdAndRequesterId(complaintId, userId)
                .orElseThrow(() -> new AppException(ErrorCode.COMPLAINT_ACCESS_DENIED));
        return complaintMapper.toResponse(complaint);
    }

    public ComplaintResponse getAdminComplaintDetail(String complaintId) {
        Complaint complaint = complaintRepository
                .findById(complaintId)
                .orElseThrow(() -> new AppException(ErrorCode.COMPLAINT_NOT_FOUND));
        return complaintMapper.toResponse(complaint);
    }

    @Transactional
    public void markRefundCompleted(String complaintId, Instant completedAt) {
        Complaint complaint = complaintRepository
                .findById(complaintId)
                .orElseThrow(() -> new AppException(ErrorCode.COMPLAINT_NOT_FOUND));
        complaint.setRefundCompleted(true);
        if (complaint.getStatus() != ComplaintStatus.RESOLVED) {
            complaint.setStatus(ComplaintStatus.RESOLVED);
            complaint.setResolvedAt(completedAt != null ? completedAt : Instant.now());
        }
        complaint.setUpdatedAt(Instant.now());
        complaintRepository.save(complaint);
    }

    private ComplaintStatus parseStatus(String status) {
        try {
            return ComplaintStatus.valueOf(status.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw new AppException(ErrorCode.COMPLAINT_INVALID_TRANSITION);
        }
    }

    private boolean isValidTransition(ComplaintStatus currentStatus, ComplaintStatus nextStatus) {
        if (currentStatus == null) {
            return nextStatus == ComplaintStatus.OPEN
                    || nextStatus == ComplaintStatus.INVESTIGATING
                    || nextStatus == ComplaintStatus.RESOLVED
                    || nextStatus == ComplaintStatus.REJECTED;
        }

        return switch (currentStatus) {
            case OPEN -> nextStatus == ComplaintStatus.INVESTIGATING
                    || nextStatus == ComplaintStatus.RESOLVED
                    || nextStatus == ComplaintStatus.REJECTED;
            case INVESTIGATING -> nextStatus == ComplaintStatus.RESOLVED || nextStatus == ComplaintStatus.REJECTED;
            case RESOLVED, REJECTED -> false;
        };
    }

    private String getMyUserId() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication.getName();
    }

    private List<String> normalizeEvidenceUrls(List<String> evidenceUrls) {
        return evidenceUrls == null ? Collections.emptyList() : evidenceUrls;
    }

    private OrderItem findOrderItem(Order order, String orderItemId) {
        return order.getItems().stream()
                .filter(item -> orderItemId.equals(item.getOrderItemId()))
                .findFirst()
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_ITEM_NOT_FOUND));
    }

    private void publishEvent(String eventType, Complaint complaint, String note) {
        try {
            OrderIssueEvent event = new OrderIssueEvent(
                    eventType,
                    complaint.getComplaintId(),
                    "COMPLAINT",
                    complaint.getOrderId(),
                    complaint.getOrderItemId(),
                    complaint.getRequesterId(),
                    complaint.getShopId(),
                    complaint.getStatus() != null ? complaint.getStatus().name() : null,
                    complaint.getReason(),
                    null,
                    null,
                    null,
                    null,
                    note,
                    normalizeEvidenceUrls(complaint.getEvidenceUrls()),
                    complaint.isRefundCompleted(),
                    Instant.now());

            outboxEventRepository.save(OutboxEvent.builder()
                    .aggregateType("COMPLAINT")
                    .aggregateId(complaint.getComplaintId())
                    .type(eventType)
                    .payload(objectMapper.writeValueAsString(event))
                    .sent(false)
                    .createdAt(Instant.now())
                    .build());
        } catch (Exception exception) {
            log.error("Failed to enqueue complaint event", exception);
            throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION);
        }
    }

    private void publishRefundCompletedEvent(Complaint complaint) {
        try {
            OrderIssueEvent event = new OrderIssueEvent(
                    "RefundCompleted",
                    complaint.getComplaintId(),
                    "COMPLAINT",
                    complaint.getOrderId(),
                    complaint.getOrderItemId(),
                    complaint.getRequesterId(),
                    complaint.getShopId(),
                    complaint.getStatus() != null ? complaint.getStatus().name() : null,
                    complaint.getReason(),
                    null,
                    null,
                    null,
                    null,
                    complaint.getResolutionNote(),
                    normalizeEvidenceUrls(complaint.getEvidenceUrls()),
                    true,
                    Instant.now());

            outboxEventRepository.save(OutboxEvent.builder()
                    .aggregateType("COMPLAINT")
                    .aggregateId(complaint.getComplaintId())
                    .type("REFUND_COMPLETED")
                    .payload(objectMapper.writeValueAsString(event))
                    .sent(false)
                    .createdAt(Instant.now())
                    .build());
        } catch (Exception exception) {
            log.error("Failed to enqueue complaint refund event", exception);
            throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION);
        }
    }

    private void markOrderRefunded(String orderId) {
        Order order =
                orderRepository.findById(orderId).orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_EXISTED));
        order.setStatus(OrderStatus.REFUNDED);
        order.setRefundCompleted(true);
        order.setRefundedAt(Instant.now());
        orderRepository.save(order);
    }
}
