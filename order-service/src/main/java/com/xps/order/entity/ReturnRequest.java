package com.xps.order.entity;

import java.time.Instant;
import java.util.List;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.persistence.Version;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Entity
@Table(
        name = "return_requests",
        uniqueConstraints =
                @UniqueConstraint(
                        name = "uk_return_order_item_requester",
                        columnNames = {"order_id", "order_item_id", "requester_id"}),
        indexes = {
            @Index(name = "idx_return_requester_created", columnList = "requester_id,created_at"),
            @Index(name = "idx_return_shop_created", columnList = "shop_id,created_at"),
            @Index(name = "idx_return_status_expiry", columnList = "status,expiry_at")
        })
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ReturnRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String returnRequestId;

    @Column(name = "order_id", nullable = false)
    String orderId;

    @Column(name = "order_item_id", nullable = false)
    String orderItemId;

    String productId;

    @Column(name = "shop_id", nullable = false)
    String shopId;

    @Column(name = "requester_id", nullable = false)
    String requesterId;

    String reason;
    String pickupAddress;
    String bankAccountNumber;
    String bankAccountName;
    String bankName;

    @ElementCollection
    @CollectionTable(name = "return_request_evidence_urls", joinColumns = @JoinColumn(name = "return_request_id"))
    @Column(name = "evidence_url")
    List<String> evidenceUrls;

    @Enumerated(EnumType.STRING)
    ReturnRequestStatus status;

    String reviewNote;
    String refundNote;
    boolean refundCompleted;

    Instant expiryAt;

    @Column(name = "created_at", nullable = false)
    Instant createdAt;

    Instant updatedAt;
    Instant approvedAt;
    Instant rejectedAt;
    Instant returningAt;
    Instant refundedAt;
    Instant completedAt;

    @Version
    long version;
}
