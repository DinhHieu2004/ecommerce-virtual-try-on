package com.xps.order.services;

import java.time.Duration;
import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

import jakarta.transaction.Transactional;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.order.clients.VendorClient;
import com.xps.order.dto.requests.ReturnRequestCreateRequest;
import com.xps.order.dto.requests.ReturnRequestReviewRequest;
import com.xps.order.dto.responses.ReturnRequestResponse;
import com.xps.order.dto.vendor.ShopResponse;
import com.xps.order.entity.Order;
import com.xps.order.entity.OrderItem;
import com.xps.order.entity.OrderStatus;
import com.xps.order.entity.OutboxEvent;
import com.xps.order.entity.ReturnRequest;
import com.xps.order.entity.ReturnRequestStatus;
import com.xps.order.exception.AppException;
import com.xps.order.exception.ErrorCode;
import com.xps.order.kafka.dto.OrderIssueEvent;
import com.xps.order.mappers.ReturnRequestMapper;
import com.xps.order.repositories.OrderRepository;
import com.xps.order.repositories.OutboxEventRepository;
import com.xps.order.repositories.ReturnRequestRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class ReturnRequestService {

    private static final int RETURN_WINDOW_DAYS = 15;

    OrderRepository orderRepository;
    ReturnRequestRepository returnRequestRepository;
    OutboxEventRepository outboxEventRepository;
    ObjectMapper objectMapper;
    VendorClient vendorClient;
    ReturnRequestMapper returnRequestMapper;

    @Transactional
    public ReturnRequestResponse createReturnRequest(ReturnRequestCreateRequest request) {
        String userId = getMyUserId();
        Order order = orderRepository
                .findByOrderIdAndUserIdWithItems(request.getOrderId(), userId)
                .orElseThrow(() -> new AppException(ErrorCode.NO_ORDER_ACCESS));

        if (order.getStatus() != OrderStatus.COMPLETED || order.getCompletedAt() == null || order.isRefundCompleted()) {
            throw new AppException(ErrorCode.ORDER_NOT_COMPLETED);
        }

        Instant expiryAt = order.getCompletedAt().plus(Duration.ofDays(RETURN_WINDOW_DAYS));
        if (expiryAt.isBefore(Instant.now())) {
            throw new AppException(ErrorCode.RETURN_WINDOW_EXPIRED);
        }

        OrderItem orderItem = findOrderItem(order, request.getOrderItemId());
        if (returnRequestRepository.existsByOrderIdAndOrderItemIdAndRequesterIdAndStatusIn(
                order.getOrderId(),
                orderItem.getOrderItemId(),
                userId,
                List.of(
                        ReturnRequestStatus.PENDING,
                        ReturnRequestStatus.APPROVED,
                        ReturnRequestStatus.RETURNING,
                        ReturnRequestStatus.REFUNDED,
                        ReturnRequestStatus.COMPLETED))) {
            throw new AppException(ErrorCode.RETURN_REQUEST_NOT_ELIGIBLE);
        }

        ReturnRequest returnRequest = returnRequestMapper.toEntity(request);
        returnRequest.setOrderId(order.getOrderId());
        returnRequest.setOrderItemId(orderItem.getOrderItemId());
        returnRequest.setProductId(orderItem.getProductId());
        returnRequest.setShopId(orderItem.getShopId());
        returnRequest.setRequesterId(userId);
        returnRequest.setStatus(ReturnRequestStatus.PENDING);
        returnRequest.setExpiryAt(expiryAt);
        returnRequest.setCreatedAt(Instant.now());
        returnRequest.setUpdatedAt(Instant.now());

        returnRequest = returnRequestRepository.save(returnRequest);
        publishEvent("ReturnRequested", returnRequest, null);
        return returnRequestMapper.toResponse(returnRequest);
    }

    public List<ReturnRequestResponse> getMyReturnRequests() {
        String userId = getMyUserId();
        return returnRequestRepository.findByRequesterIdOrderByCreatedAtDesc(userId).stream()
                .map(returnRequestMapper::toResponse)
                .toList();
    }

    public List<ReturnRequestResponse> getSellerReturnRequests(String status) {
        String shopId = getMyShopId();
        ReturnRequestStatus filterStatus = status == null || status.isBlank() ? null : parseStatus(status);
        List<ReturnRequest> requests = filterStatus == null
                ? returnRequestRepository.findByShopIdOrderByCreatedAtDesc(shopId)
                : returnRequestRepository.findByShopIdOrderByCreatedAtDesc(shopId).stream()
                        .filter(item -> item.getStatus() == filterStatus)
                        .toList();
        return requests.stream().map(returnRequestMapper::toResponse).toList();
    }

    @Transactional
    public ReturnRequestResponse reviewReturnRequest(String returnRequestId, ReturnRequestReviewRequest request) {
        String shopId = getMyShopId();
        ReturnRequest returnRequest = returnRequestRepository
                .findByReturnRequestIdAndShopId(returnRequestId, shopId)
                .orElseThrow(() -> new AppException(ErrorCode.RETURN_REQUEST_ACCESS_DENIED));

        ReturnRequestStatus nextStatus = parseStatus(request.getStatus());
        if (returnRequest.getStatus() != ReturnRequestStatus.PENDING
                || (nextStatus != ReturnRequestStatus.APPROVED && nextStatus != ReturnRequestStatus.REJECTED)) {
            throw new AppException(ErrorCode.RETURN_REQUEST_INVALID_TRANSITION);
        }

        returnRequest.setReviewNote(request.getNote());
        returnRequest.setUpdatedAt(Instant.now());

        if (nextStatus == ReturnRequestStatus.APPROVED) {
            returnRequest.setStatus(ReturnRequestStatus.APPROVED);
            returnRequest.setApprovedAt(Instant.now());
            returnRequest = returnRequestRepository.save(returnRequest);
            publishEvent("ReturnApproved", returnRequest, request.getNote());
        } else {
            returnRequest.setStatus(ReturnRequestStatus.REJECTED);
            returnRequest.setRejectedAt(Instant.now());
            returnRequest = returnRequestRepository.save(returnRequest);
            publishEvent("ReturnRejected", returnRequest, request.getNote());
        }

        return returnRequestMapper.toResponse(returnRequest);
    }

    @Transactional
    public ReturnRequestResponse markReturning(String returnRequestId) {
        String userId = getMyUserId();
        ReturnRequest returnRequest = returnRequestRepository
                .findByReturnRequestIdAndRequesterId(returnRequestId, userId)
                .orElseThrow(() -> new AppException(ErrorCode.RETURN_REQUEST_ACCESS_DENIED));

        if (returnRequest.getStatus() != ReturnRequestStatus.APPROVED) {
            throw new AppException(ErrorCode.RETURN_REQUEST_INVALID_TRANSITION);
        }

        returnRequest.setStatus(ReturnRequestStatus.RETURNING);
        returnRequest.setReturningAt(Instant.now());
        returnRequest.setUpdatedAt(Instant.now());
        returnRequest = returnRequestRepository.save(returnRequest);
        return returnRequestMapper.toResponse(returnRequest);
    }

    @Transactional
    public ReturnRequestResponse confirmReturnedGoods(String returnRequestId, String note) {
        String shopId = getMyShopId();
        ReturnRequest returnRequest = returnRequestRepository
                .findByReturnRequestIdAndShopId(returnRequestId, shopId)
                .orElseThrow(() -> new AppException(ErrorCode.RETURN_REQUEST_ACCESS_DENIED));

        if (returnRequest.getStatus() != ReturnRequestStatus.RETURNING
                && returnRequest.getStatus() != ReturnRequestStatus.APPROVED) {
            throw new AppException(ErrorCode.RETURN_REQUEST_INVALID_TRANSITION);
        }

        returnRequest.setStatus(ReturnRequestStatus.REFUNDED);
        returnRequest.setRefundNote(note);
        returnRequest.setRefundedAt(Instant.now());
        returnRequest.setUpdatedAt(Instant.now());
        returnRequest = returnRequestRepository.save(returnRequest);
        publishEvent("RefundRequested", returnRequest, note);
        return returnRequestMapper.toResponse(returnRequest);
    }

    @Transactional
    public void markRefundCompleted(String returnRequestId, Instant completedAt) {
        ReturnRequest returnRequest = returnRequestRepository
                .findById(returnRequestId)
                .orElseThrow(() -> new AppException(ErrorCode.RETURN_REQUEST_NOT_FOUND));

        returnRequest.setStatus(ReturnRequestStatus.COMPLETED);
        returnRequest.setRefundCompleted(true);
        returnRequest.setCompletedAt(completedAt != null ? completedAt : Instant.now());
        returnRequest.setUpdatedAt(Instant.now());
        returnRequestRepository.save(returnRequest);
    }

    @Scheduled(fixedDelay = 60_000)
    @Transactional
    public void expirePendingRequests() {
        Instant now = Instant.now();
        List<ReturnRequest> expired =
                returnRequestRepository.findByStatusAndExpiryAtBefore(ReturnRequestStatus.PENDING, now);

        for (ReturnRequest request : expired) {
            request.setStatus(ReturnRequestStatus.AUTO_REJECTED);
            request.setRejectedAt(now);
            request.setUpdatedAt(now);
            returnRequestRepository.save(request);
            publishEvent("ReturnRejected", request, "Expired after 15 days");
        }
    }

    public ReturnRequestResponse getMyReturnRequestDetail(String returnRequestId) {
        String userId = getMyUserId();
        ReturnRequest returnRequest = returnRequestRepository
                .findByReturnRequestIdAndRequesterId(returnRequestId, userId)
                .orElseThrow(() -> new AppException(ErrorCode.RETURN_REQUEST_ACCESS_DENIED));
        return returnRequestMapper.toResponse(returnRequest);
    }

    public ReturnRequestResponse getSellerReturnRequestDetail(String returnRequestId) {
        String shopId = getMyShopId();
        ReturnRequest returnRequest = returnRequestRepository
                .findByReturnRequestIdAndShopId(returnRequestId, shopId)
                .orElseThrow(() -> new AppException(ErrorCode.RETURN_REQUEST_ACCESS_DENIED));
        return returnRequestMapper.toResponse(returnRequest);
    }

    private ReturnRequestStatus parseStatus(String status) {
        try {
            return ReturnRequestStatus.valueOf(status.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw new AppException(ErrorCode.RETURN_REQUEST_INVALID_TRANSITION);
        }
    }

    private OrderItem findOrderItem(Order order, String orderItemId) {
        return order.getItems().stream()
                .filter(item -> orderItemId.equals(item.getOrderItemId()))
                .findFirst()
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_ITEM_NOT_FOUND));
    }

    private String getMyUserId() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication.getName();
    }

    private String getMyShopId() {
        var response = vendorClient.getMyShop();
        ShopResponse shop = response != null ? response.getResult() : null;
        if (shop == null || shop.getShopId() == null || shop.getShopId().isBlank()) {
            throw new AppException(ErrorCode.SHOP_NOT_FOUND);
        }
        return shop.getShopId();
    }

    private List<String> normalizeEvidenceUrls(List<String> evidenceUrls) {
        return evidenceUrls == null ? Collections.emptyList() : evidenceUrls;
    }

    private void publishEvent(String eventType, ReturnRequest returnRequest, String note) {
        try {
            OrderIssueEvent event = new OrderIssueEvent(
                    eventType,
                    returnRequest.getReturnRequestId(),
                    "RETURN_REQUEST",
                    returnRequest.getOrderId(),
                    returnRequest.getOrderItemId(),
                    returnRequest.getRequesterId(),
                    returnRequest.getShopId(),
                    returnRequest.getStatus() != null
                            ? returnRequest.getStatus().name()
                            : null,
                    returnRequest.getReason(),
                    returnRequest.getPickupAddress(),
                    returnRequest.getBankAccountNumber(),
                    returnRequest.getBankAccountName(),
                    returnRequest.getBankName(),
                    note,
                    normalizeEvidenceUrls(returnRequest.getEvidenceUrls()),
                    returnRequest.isRefundCompleted(),
                    Instant.now());

            outboxEventRepository.save(OutboxEvent.builder()
                    .aggregateType("RETURN_REQUEST")
                    .topic("order-issue-topic")
                    .aggregateId(returnRequest.getReturnRequestId())
                    .type(eventType)
                    .payload(objectMapper.writeValueAsString(event))
                    .sent(false)
                    .createdAt(Instant.now())
                    .build());
        } catch (Exception exception) {
            log.error("Failed to enqueue return event", exception);
            throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION);
        }
    }
}
