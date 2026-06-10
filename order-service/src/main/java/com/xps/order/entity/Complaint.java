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
@Table(name = "complaints")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class Complaint {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String complaintId;

    String orderId;
    String orderItemId;
    String productId;
    String shopId;
    String requesterId;
    String subject;
    String reason;
    String details;

    @ElementCollection
    @CollectionTable(name = "complaint_evidence_urls", joinColumns = @JoinColumn(name = "complaint_id"))
    @Column(name = "evidence_url")
    List<String> evidenceUrls;

    @Enumerated(EnumType.STRING)
    ComplaintStatus status;

    String resolutionNote;
    boolean refundRequested;
    boolean refundCompleted;

    Instant createdAt;
    Instant updatedAt;
    Instant investigatedAt;
    Instant resolvedAt;
    Instant rejectedAt;
}
