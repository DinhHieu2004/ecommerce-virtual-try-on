package com.xps.vendor.repository;

import java.time.Instant;

import org.springframework.data.jpa.repository.JpaRepository;

import com.xps.vendor.entity.ProcessedReviewEvent;

public interface ProcessedReviewEventRepository extends JpaRepository<ProcessedReviewEvent, String> {
    long deleteByProcessedAtBefore(Instant cutoff);
}
