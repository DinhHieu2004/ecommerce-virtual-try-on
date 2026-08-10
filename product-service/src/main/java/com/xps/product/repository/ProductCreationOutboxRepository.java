package com.xps.product.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.xps.product.entity.ProductCreationOutboxEvent;

public interface ProductCreationOutboxRepository extends JpaRepository<ProductCreationOutboxEvent, String> {
    Optional<ProductCreationOutboxEvent> findByProductId(String productId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query(
            """
			select e from ProductCreationOutboxEvent e
			where (e.status = com.xps.product.entity.ProductCreationOutboxStatus.PENDING and e.nextAttemptAt <= :now)
			or (e.status = com.xps.product.entity.ProductCreationOutboxStatus.PROCESSING and e.lockedAt < :staleBefore)
			order by e.createdAt
			""")
    List<ProductCreationOutboxEvent> findDueForUpdate(
            @Param("now") Instant now, @Param("staleBefore") Instant staleBefore, Pageable pageable);

    @Modifying
    @Query(
            "delete from ProductCreationOutboxEvent e where e.status = com.xps.product.entity.ProductCreationOutboxStatus.SENT and e.sentAt < :cutoff")
    int deleteSentBefore(@Param("cutoff") Instant cutoff);
}
