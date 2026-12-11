package com.xps.identity.service;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.transaction.PlatformTransactionManager;

import com.xps.identity.entity.RegistrationSaga;
import com.xps.identity.entity.RegistrationStatus;
import com.xps.identity.repository.RegistrationSagaRepository;

@ExtendWith(MockitoExtension.class)
class RegistrationCompensationSchedulerTest {

    @Mock
    RegistrationSagaRepository registrationSagaRepository;

    @Mock
    RegistrationCompensationService registrationCompensationService;

    @Mock
    PlatformTransactionManager transactionManager;

    RegistrationCompensationScheduler scheduler;

    @BeforeEach
    void setUp() {
        scheduler = new RegistrationCompensationScheduler(
                registrationSagaRepository, registrationCompensationService, transactionManager, 300);
    }

    @Test
    void compensatesAllTimedOutPendingRegistrations() {
        RegistrationSaga stale = RegistrationSaga.builder()
                .registrationId("reg-stale")
                .userId("user-stale")
                .status(RegistrationStatus.PENDING_PROFILE)
                .createdAt(Instant.now().minusSeconds(600))
                .build();
        when(registrationSagaRepository.findTop50ByStatusAndCreatedAtBeforeOrderByCreatedAtAsc(
                        eq(RegistrationStatus.PENDING_PROFILE), any(Instant.class)))
                .thenReturn(List.of(stale));

        scheduler.compensateTimedOutRegistrations();

        verify(registrationCompensationService)
                .compensateTimedOutRegistration("reg-stale", "Profile creation timed out");
    }
}
