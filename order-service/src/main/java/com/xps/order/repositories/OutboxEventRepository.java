package com.xps.order.repositories;

import java.time.Instant;
import java.util.List;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.xps.order.entity.OutboxEvent;

@Repository
public interface OutboxEventRepository extends JpaRepository<OutboxEvent, String> {
    List<OutboxEvent> findTop20BySentFalseOrderByCreatedAtAsc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query(
            """
			select e from OutboxEvent e
			where e.sent = false and e.dead = false and e.nextAttemptAt <= :now
			and (e.lockedAt is null or e.lockedAt < :staleBefore)
			order by e.createdAt asc
			""")
    List<OutboxEvent> findDueForUpdate(
            @Param("now") Instant now, @Param("staleBefore") Instant staleBefore, Pageable pageable);

    @Modifying
    @Query("delete from OutboxEvent e where e.sent = true and e.sentAt < :before")
    int deleteSentBefore(@Param("before") Instant before);
}
