package com.xps.identity.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.xps.identity.entity.RegistrationSaga;
import com.xps.identity.entity.RegistrationStatus;

@Repository
public interface RegistrationSagaRepository extends JpaRepository<RegistrationSaga, String> {
    Optional<RegistrationSaga> findByUserId(String userId);

    List<RegistrationSaga> findTop50ByStatusAndCreatedAtBeforeOrderByCreatedAtAsc(
            RegistrationStatus status, Instant before);
}
