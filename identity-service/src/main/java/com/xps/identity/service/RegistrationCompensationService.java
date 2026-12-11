package com.xps.identity.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.xps.identity.entity.RegistrationSaga;
import com.xps.identity.entity.RegistrationStatus;
import com.xps.identity.entity.User;
import com.xps.identity.entity.UserStatus;
import com.xps.identity.kafka.dto.NotificationEvent;
import com.xps.identity.kafka.dto.UserProfileDeletionRequested;
import com.xps.identity.kafka.producer.NotificationProducer;
import com.xps.identity.repository.OutboxEventRepository;
import com.xps.identity.repository.RegistrationSagaRepository;
import com.xps.identity.repository.UserRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.experimental.NonFinal;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class RegistrationCompensationService {
    private static final int MAX_REASON_LENGTH = 1000;
    private static final String PROFILE_CREATION_EVENT_TYPE = "USER_PROFILE_CREATION_REQUESTED";
    private static final String PROFILE_DELETION_EVENT_TYPE = "USER_PROFILE_DELETION_REQUESTED";

    UserRepository userRepository;
    RegistrationSagaRepository registrationSagaRepository;
    OutboxEventRepository outboxEventRepository;
    OutboxService outboxService;
    NotificationProducer notificationProducer;

    @NonFinal
    @Value("${app.kafka.topic.profile-deletion-requested:user-profile-deletion-requested}")
    String profileDeletionTopic = "user-profile-deletion-requested";

    /**
     * Compensates a registration when profile creation fails in profile-service.
     */
    @Transactional
    public void compensateFailedRegistration(RegistrationSaga saga, String reason) {
        compensate(saga, RegistrationStatus.PROFILE_FAILED, reason, false);
    }

    /**
     * Compensates a registration that stayed in PENDING_PROFILE past the timeout window.
     */
    @Transactional
    public void compensateTimedOutRegistration(String registrationId, String reason) {
        RegistrationSaga saga =
                registrationSagaRepository.findById(registrationId).orElse(null);
        if (saga == null || saga.getStatus() != RegistrationStatus.PENDING_PROFILE) {
            return;
        }
        compensate(saga, RegistrationStatus.COMPENSATED, reason, true);
    }

    /**
     * Requests profile deletion when a late success arrives after the registration was already rolled back.
     */
    @Transactional
    public void compensateLateProfileCreation(String registrationId, String userId, String reason) {
        log.warn(
                "Compensating late profile creation for registration {} and user {}: {}",
                registrationId,
                userId,
                reason);
        queueProfileDeletion(registrationId, userId, reason);
    }

    private void compensate(
            RegistrationSaga saga, RegistrationStatus targetStatus, String reason, boolean requestProfileDeletion) {
        if (saga.getStatus() == RegistrationStatus.PROFILE_CREATED) {
            log.warn("Ignoring compensation for already completed registration {}", saga.getRegistrationId());
            return;
        }
        if (saga.getStatus() == RegistrationStatus.PROFILE_FAILED
                || saga.getStatus() == RegistrationStatus.COMPENSATED) {
            return;
        }

        String normalizedReason = truncateReason(reason);
        User user = userRepository.findById(saga.getUserId()).orElse(null);
        if (user != null) {
            if (user.getStatus() == UserStatus.ACTIVE) {
                log.error(
                        "Refusing to compensate ACTIVE user {} for registration {}",
                        user.getId(),
                        saga.getRegistrationId());
                return;
            }
            userRepository.delete(user);
            sendFailureNotification(user);
        }

        outboxEventRepository.markDeadPendingByCorrelationIdAndType(
                saga.getRegistrationId(), PROFILE_CREATION_EVENT_TYPE, normalizedReason);

        saga.setStatus(targetStatus);
        saga.setFailureReason(normalizedReason);
        registrationSagaRepository.save(saga);

        if (requestProfileDeletion) {
            queueProfileDeletion(saga.getRegistrationId(), saga.getUserId(), normalizedReason);
        }
        log.info(
                "Compensated registration {} (userId={}, status={})",
                saga.getRegistrationId(),
                saga.getUserId(),
                targetStatus);
    }

    private void queueProfileDeletion(String registrationId, String userId, String reason) {
        String topic =
                StringUtils.hasText(profileDeletionTopic) ? profileDeletionTopic : "user-profile-deletion-requested";
        outboxService.saveEvent(
                topic,
                registrationId,
                "USER",
                userId,
                PROFILE_DELETION_EVENT_TYPE,
                UserProfileDeletionRequested.builder()
                        .registrationId(registrationId)
                        .userId(userId)
                        .reason(truncateReason(reason))
                        .build());
    }

    private void sendFailureNotification(User user) {
        if (!StringUtils.hasText(user.getEmail())) {
            return;
        }
        try {
            notificationProducer.send(NotificationEvent.builder()
                    .channel("EMAIL")
                    .recipient(user.getEmail())
                    .subject("Registration failed")
                    .body("Hello, " + user.getUsername()
                            + ". Your registration could not be completed. Please try again.")
                    .build());
        } catch (Exception exception) {
            log.warn("Failed to send registration failure notification for user {}", user.getId(), exception);
        }
    }

    private String truncateReason(String reason) {
        if (!StringUtils.hasText(reason)) {
            return "Profile creation failed";
        }
        return reason.length() <= MAX_REASON_LENGTH ? reason : reason.substring(0, MAX_REASON_LENGTH);
    }
}
