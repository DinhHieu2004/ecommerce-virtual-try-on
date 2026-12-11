package com.xps.identity.repository;

import java.time.Instant;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.xps.identity.entity.OutboxEvent;

@Repository
public interface OutboxEventRepository extends JpaRepository<OutboxEvent, String> {

    @Query(
            value =
                    """
			SELECT *
			FROM outbox_events
			WHERE sent = false
			AND dead = false
			AND next_attempt_at <= :now
			AND (
					locked_at IS NULL
					OR locked_at < :lockExpiredBefore
			)
			ORDER BY created_at ASC
			LIMIT :limit
			FOR UPDATE SKIP LOCKED
			""",
            nativeQuery = true)
    List<OutboxEvent> findDueForUpdate(
            @Param("now") Instant now,
            @Param("lockExpiredBefore") Instant lockExpiredBefore,
            @Param("limit") int limit);

    @Modifying
    @Query("""
			DELETE FROM OutboxEvent e
			WHERE e.sent = true
			AND e.sentAt < :before
			""")
    int deleteSentBefore(@Param("before") Instant before);

    @Modifying
    @Query(
            """
			UPDATE OutboxEvent e
			SET e.dead = true, e.lockedAt = null, e.lastError = :reason
			WHERE e.correlationId = :correlationId
			AND e.type = :eventType
			AND e.sent = false
			AND e.dead = false
			""")
    int markDeadPendingByCorrelationIdAndType(
            @Param("correlationId") String correlationId,
            @Param("eventType") String eventType,
            @Param("reason") String reason);
}
