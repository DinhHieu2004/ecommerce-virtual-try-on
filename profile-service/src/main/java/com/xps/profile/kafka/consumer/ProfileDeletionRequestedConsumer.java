package com.xps.profile.kafka.consumer;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.profile.kafka.dto.UserProfileDeletionRequested;
import com.xps.profile.service.UserProfileService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@RequiredArgsConstructor
@Slf4j
public class ProfileDeletionRequestedConsumer {
    private final ObjectMapper objectMapper;
    private final UserProfileService userProfileService;

    @KafkaListener(topics = "${app.kafka.topic.profile-deletion-requested}", groupId = "profile-registration")
    public void consume(String payload) throws Exception {
        // Unwrap JSON-encoded String payload from OutboxEventProducer.
        if (objectMapper.readTree(payload).isTextual()) {
            payload = objectMapper.readTree(payload).asText();
        }
        UserProfileDeletionRequested event = objectMapper.readValue(payload, UserProfileDeletionRequested.class);
        if (event.userId() == null || event.userId().isBlank()) {
            log.warn(
                    "Ignoring profile deletion compensation without userId for registration {}",
                    event.registrationId());
            return;
        }
        userProfileService.deleteByUserId(event.userId());
        log.info(
                "Compensated profile for user {} (registrationId={}, reason={})",
                event.userId(),
                event.registrationId(),
                event.reason());
    }
}
