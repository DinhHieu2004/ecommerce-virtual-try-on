package com.xps.order.repositories;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.xps.order.entity.CheckoutCompensationStatus;
import com.xps.order.entity.CheckoutCompensationTask;
import com.xps.order.entity.CheckoutCompensationType;

public interface CheckoutCompensationTaskRepository extends JpaRepository<CheckoutCompensationTask, String> {
    Optional<CheckoutCompensationTask> findByOrderIdAndType(String orderId, CheckoutCompensationType type);

    Optional<CheckoutCompensationTask> findBySagaIdAndOrderIdAndType(
            String sagaId, String orderId, CheckoutCompensationType type);

    boolean existsBySagaIdAndStatus(String sagaId, CheckoutCompensationStatus status);

    boolean existsBySagaIdAndStatusNot(String sagaId, CheckoutCompensationStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query(
            """
			select t from CheckoutCompensationTask t
			where (t.status = com.xps.order.entity.CheckoutCompensationStatus.PENDING and t.nextAttemptAt <= :now)
			or (t.status = com.xps.order.entity.CheckoutCompensationStatus.PROCESSING and t.lockedAt < :staleBefore)
			order by t.createdAt asc
			""")
    List<CheckoutCompensationTask> findDueForUpdate(
            @Param("now") Instant now, @Param("staleBefore") Instant staleBefore, Pageable pageable);

    long deleteByStatusAndCompletedAtBefore(CheckoutCompensationStatus status, Instant cutoff);
}
