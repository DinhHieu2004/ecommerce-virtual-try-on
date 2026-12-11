package com.xps.profile.kafka.consumer;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.profile.dto.request.ProfileCreationRequest;
import com.xps.profile.kafka.dto.UserProfileCreationRequested;
import com.xps.profile.kafka.dto.UserProfileCreationResult;
import com.xps.profile.kafka.producer.ProfileCreationResultProducer;
import com.xps.profile.service.UserProfileService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@RequiredArgsConstructor
@Slf4j
public class ProfileCreationRequestedConsumer {
    private final ObjectMapper objectMapper;
    private final UserProfileService userProfileService;
    private final ProfileCreationResultProducer resultProducer;

    @KafkaListener(topics = "${app.kafka.topic.profile-creation-requested}", groupId = "profile-registration")
    public void consume(String payload) throws Exception {
        // The producer may use JsonSerializer for a String payload; unwrap that JSON string first.
        if (objectMapper.readTree(payload).isTextual()) {
            payload = objectMapper.readTree(payload).asText();
        }
        UserProfileCreationRequested event = objectMapper.readValue(payload, UserProfileCreationRequested.class);
        try {
            userProfileService.createProfile(ProfileCreationRequest.builder()
                    .userId(event.userId())
                    .username(event.username())
                    .email(event.email())
                    .firstName(event.firstName())
                    .lastName(event.lastName())
                    .dob(event.dob())
                    .city(event.city())
                    .build());
            resultProducer.send(new UserProfileCreationResult(event.registrationId(), event.userId(), true, null));
        } catch (Exception exception) {
            log.error("Could not create profile for user {}", event.userId(), exception);
            resultProducer.send(new UserProfileCreationResult(
                    event.registrationId(),
                    event.userId(),
                    false,
                    exception.getMessage() == null ? "Profile creation failed" : exception.getMessage()));
        }
    }
}
