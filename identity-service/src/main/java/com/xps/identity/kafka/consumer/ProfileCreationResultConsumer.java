package com.xps.identity.kafka.consumer;

import jakarta.transaction.Transactional;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.identity.entity.RegistrationStatus;
import com.xps.identity.entity.UserStatus;
import com.xps.identity.kafka.dto.NotificationEvent;
import com.xps.identity.kafka.dto.UserProfileCreationResult;
import com.xps.identity.kafka.producer.NotificationProducer;
import com.xps.identity.repository.RegistrationSagaRepository;
import com.xps.identity.repository.UserRepository;
import com.xps.identity.service.RegistrationCompensationService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@RequiredArgsConstructor
@Slf4j
public class ProfileCreationResultConsumer {
    private final ObjectMapper objectMapper;
    private final RegistrationSagaRepository registrationSagaRepository;
    private final UserRepository userRepository;
    private final NotificationProducer notificationProducer;
    private final RegistrationCompensationService registrationCompensationService;

    @KafkaListener(topics = "${app.kafka.topic.profile-creation-result}", groupId = "identity-profile-registration")
    @Transactional
    public void consume(String payload) throws JsonProcessingException {
        if (objectMapper.readTree(payload).isTextual()) {
            payload = objectMapper.readTree(payload).asText();
        }
        UserProfileCreationResult event = objectMapper.readValue(payload, UserProfileCreationResult.class);
        var saga = registrationSagaRepository.findById(event.registrationId()).orElse(null);
        if (saga == null || !saga.getUserId().equals(event.userId())) {
            log.warn("Ignoring profile result for unknown registration {}", event.registrationId());
            return;
        }
        if (event.success()) {
            if (saga.getStatus() == RegistrationStatus.PROFILE_CREATED) {
                return;
            }
            if (saga.getStatus() != RegistrationStatus.PENDING_PROFILE) {
                registrationCompensationService.compensateLateProfileCreation(
                        saga.getRegistrationId(),
                        saga.getUserId(),
                        "Late profile creation result received while saga status is " + saga.getStatus());
                return;
            }
            var user = userRepository.findById(event.userId()).orElse(null);
            if (user == null) {
                registrationCompensationService.compensateLateProfileCreation(
                        saga.getRegistrationId(),
                        saga.getUserId(),
                        "User no longer exists when profile creation succeeded");
                return;
            }
            user.setStatus(UserStatus.ACTIVE);
            userRepository.save(user);
            saga.setStatus(RegistrationStatus.PROFILE_CREATED);
            saga.setFailureReason(null);
            registrationSagaRepository.save(saga);
            sendWelcomeNotification(user.getEmail(), user.getUsername());
        } else {
            registrationCompensationService.compensateFailedRegistration(saga, event.reason());
        }
    }

    private void sendWelcomeNotification(String email, String username) {
        try {
            notificationProducer.send(NotificationEvent.builder()
                    .channel("EMAIL")
                    .recipient(email)
                    .subject("Welcome to shop")
                    .body("Hello, " + username)
                    .build());
        } catch (Exception exception) {
            log.warn("Failed to send welcome notification to {}", email, exception);
        }
    }
}
