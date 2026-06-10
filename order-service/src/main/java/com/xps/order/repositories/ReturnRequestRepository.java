package com.xps.order.repositories;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.xps.order.entity.ReturnRequest;
import com.xps.order.entity.ReturnRequestStatus;

@Repository
public interface ReturnRequestRepository extends JpaRepository<ReturnRequest, String> {
    List<ReturnRequest> findByRequesterIdOrderByCreatedAtDesc(String requesterId);

    List<ReturnRequest> findByShopIdOrderByCreatedAtDesc(String shopId);

    Optional<ReturnRequest> findByReturnRequestIdAndRequesterId(String returnRequestId, String requesterId);

    Optional<ReturnRequest> findByReturnRequestIdAndShopId(String returnRequestId, String shopId);

    List<ReturnRequest> findByStatusAndExpiryAtBefore(ReturnRequestStatus status, Instant expiryAt);

    boolean existsByOrderIdAndOrderItemIdAndRequesterIdAndStatusIn(
            String orderId, String orderItemId, String requesterId, List<ReturnRequestStatus> statuses);
}
