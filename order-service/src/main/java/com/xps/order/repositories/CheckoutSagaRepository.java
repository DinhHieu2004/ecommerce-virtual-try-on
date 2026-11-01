package com.xps.order.repositories;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.xps.order.entity.CheckoutSaga;
import com.xps.order.entity.CheckoutSagaState;

public interface CheckoutSagaRepository extends JpaRepository<CheckoutSaga, String> {
    Optional<CheckoutSaga> findByCheckoutIdAndUserId(String checkoutId, String userId);

    @Query("select s from CheckoutSaga s where s.state in :states and s.updatedAt < :before")
    List<CheckoutSaga> findTimedOut(
            @Param("states") Collection<CheckoutSagaState> states, @Param("before") Instant before);
}
