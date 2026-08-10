package com.xps.product.repository;

import java.time.Instant;
import java.util.List;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.xps.product.entity.StockReservationItem;
import com.xps.product.entity.StockReservationStatus;

public interface StockReservationItemRepository extends JpaRepository<StockReservationItem, String> {

    List<StockReservationItem> findAllByReservationId(String reservationId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from StockReservationItem r where r.reservationId = :reservationId")
    List<StockReservationItem> findAllByReservationIdForUpdate(@Param("reservationId") String reservationId);

    long deleteByStatusAndUpdatedAtBefore(StockReservationStatus status, Instant cutoff);
}
