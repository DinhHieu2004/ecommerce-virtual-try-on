package com.xps.identity.service;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.xps.identity.entity.RegistrationSaga;
import com.xps.identity.entity.RegistrationStatus;
import com.xps.identity.repository.RegistrationSagaRepository;

import lombok.AccessLevel;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Component
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class RegistrationCompensationScheduler {
    RegistrationSagaRepository registrationSagaRepository;
    RegistrationCompensationService registrationCompensationService;
    TransactionTemplate transactionTemplate;
    long profileTimeoutSeconds;

    public RegistrationCompensationScheduler(
            RegistrationSagaRepository registrationSagaRepository,
            RegistrationCompensationService registrationCompensationService,
            PlatformTransactionManager transactionManager,
            @Value("${app.registration.profile-timeout-seconds:300}") long profileTimeoutSeconds) {
        this.registrationSagaRepository = registrationSagaRepository;
        this.registrationCompensationService = registrationCompensationService;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
        this.profileTimeoutSeconds = profileTimeoutSeconds;
    }

    /**
     * Periodically compensates stale PENDING_PROFILE registrations that exceeded the timeout.
     */
    @Scheduled(fixedDelayString = "${app.registration.compensation-poll-interval:60000}")
    public void compensateTimedOutRegistrations() {
        Instant cutoff = Instant.now().minus(Duration.ofSeconds(Math.max(1, profileTimeoutSeconds)));
        List<RegistrationSaga> staleSagas =
                registrationSagaRepository.findTop50ByStatusAndCreatedAtBeforeOrderByCreatedAtAsc(
                        RegistrationStatus.PENDING_PROFILE, cutoff);

        for (RegistrationSaga saga : staleSagas) {
            try {
                transactionTemplate.executeWithoutResult(
                        status -> registrationCompensationService.compensateTimedOutRegistration(
                                saga.getRegistrationId(), "Profile creation timed out"));
            } catch (Exception exception) {
                log.error("Failed to compensate timed-out registration {}", saga.getRegistrationId(), exception);
            }
        }
    }
}
