package com.xps.profile.kafka.consumer;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.profile.kafka.dto.UserProfileDeletionRequested;
import com.xps.profile.service.UserProfileService;

@ExtendWith(MockitoExtension.class)
class ProfileDeletionRequestedConsumerTest {

    ObjectMapper objectMapper = new ObjectMapper();

    @Mock
    UserProfileService userProfileService;

    ProfileDeletionRequestedConsumer consumer;

    @BeforeEach
    void setUp() {
        consumer = new ProfileDeletionRequestedConsumer(objectMapper, userProfileService);
    }

    @Test
    void unwrapsJsonStringAndDeletesProfile() throws Exception {
        String innerJson = objectMapper.writeValueAsString(
                new UserProfileDeletionRequested("reg-1", "user-1", "Profile creation timed out"));
        String doubleEncodedPayload = objectMapper.writeValueAsString(innerJson);

        consumer.consume(doubleEncodedPayload);

        verify(userProfileService).deleteByUserId("user-1");
    }

    @Test
    void ignoresEventWithoutUserId() throws Exception {
        String payload = objectMapper.writeValueAsString(
                new UserProfileDeletionRequested("reg-1", " ", "Profile creation timed out"));

        consumer.consume(payload);

        verifyNoInteractions(userProfileService);
    }
}
