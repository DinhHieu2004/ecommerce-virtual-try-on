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
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Entity
@Table(name = "return_requests")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ReturnRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String returnRequestId;

    String orderId;
    String orderItemId;
    String productId;
    String shopId;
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
    Instant createdAt;
    Instant updatedAt;
    Instant approvedAt;
    Instant rejectedAt;
    Instant returningAt;
    Instant refundedAt;
    Instant completedAt;
}
