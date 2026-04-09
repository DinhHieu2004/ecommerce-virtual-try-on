package com.xps.promotion.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.xps.promotion.entity.OutboxEvent;

public interface OutboxEventRepository extends JpaRepository<OutboxEvent, String> {
    List<OutboxEvent> findTop50BySentFalseOrderByCreatedAtAsc();
}
