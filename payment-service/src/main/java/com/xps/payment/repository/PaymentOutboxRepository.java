package com.xps.payment.repository;

import java.time.Instant;
import java.util.List;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.xps.payment.entity.PaymentOutboxEvent;

public interface PaymentOutboxRepository extends JpaRepository<PaymentOutboxEvent, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query(
            """
			select e from PaymentOutboxEvent e
			where (e.status = com.xps.payment.entity.PaymentOutboxStatus.PENDING and e.nextAttemptAt <= :now)
			or (e.status = com.xps.payment.entity.PaymentOutboxStatus.PROCESSING and e.lockedAt < :staleBefore)
			order by e.createdAt asc
			""")
    List<PaymentOutboxEvent> findDueForUpdate(
            @Param("now") Instant now, @Param("staleBefore") Instant staleBefore, Pageable pageable);

    @Modifying
    @Query(
            "delete from PaymentOutboxEvent e where e.status = com.xps.payment.entity.PaymentOutboxStatus.SENT and e.sentAt < :before")
    int deleteSentBefore(@Param("before") Instant before);
}
