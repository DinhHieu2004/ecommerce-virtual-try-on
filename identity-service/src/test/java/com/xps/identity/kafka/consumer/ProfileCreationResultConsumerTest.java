package com.xps.identity.kafka.consumer;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.identity.entity.RegistrationSaga;
import com.xps.identity.entity.RegistrationStatus;
import com.xps.identity.entity.User;
import com.xps.identity.entity.UserStatus;
import com.xps.identity.kafka.dto.UserProfileCreationResult;
import com.xps.identity.kafka.producer.NotificationProducer;
import com.xps.identity.repository.RegistrationSagaRepository;
import com.xps.identity.repository.UserRepository;
import com.xps.identity.service.RegistrationCompensationService;

@ExtendWith(MockitoExtension.class)
class ProfileCreationResultConsumerTest {

    ObjectMapper objectMapper = new ObjectMapper();

    @Mock
    RegistrationSagaRepository registrationSagaRepository;

    @Mock
    UserRepository userRepository;

    @Mock
    NotificationProducer notificationProducer;

    @Mock
    RegistrationCompensationService registrationCompensationService;

    ProfileCreationResultConsumer consumer;

    @BeforeEach
    void setUp() {
        consumer = new ProfileCreationResultConsumer(
                objectMapper,
                registrationSagaRepository,
                userRepository,
                notificationProducer,
                registrationCompensationService);
    }

    @Test
    void consumesSuccessAndActivatesPendingUser() throws Exception {
        RegistrationSaga saga = RegistrationSaga.builder()
                .registrationId("reg-1")
                .userId("user-1")
                .status(RegistrationStatus.PENDING_PROFILE)
                .build();
        User user = User.builder()
                .id("user-1")
                .username("buyer")
                .email("buyer@example.com")
                .status(UserStatus.INACTIVE)
                .build();
        when(registrationSagaRepository.findById("reg-1")).thenReturn(Optional.of(saga));
        when(userRepository.findById("user-1")).thenReturn(Optional.of(user));

        String payload = objectMapper.writeValueAsString(new UserProfileCreationResult("reg-1", "user-1", true, null));
        consumer.consume(payload);

        assertEquals(UserStatus.ACTIVE, user.getStatus());
        assertEquals(RegistrationStatus.PROFILE_CREATED, saga.getStatus());
        verify(userRepository).save(user);
        verify(registrationSagaRepository).save(saga);
        verify(notificationProducer).send(any());
        verifyNoInteractions(registrationCompensationService);
    }

    @Test
    void consumesFailureAndDelegatesToCompensationService() throws Exception {
        RegistrationSaga saga = RegistrationSaga.builder()
                .registrationId("reg-1")
                .userId("user-1")
                .status(RegistrationStatus.PENDING_PROFILE)
                .build();
        when(registrationSagaRepository.findById("reg-1")).thenReturn(Optional.of(saga));

        String payload = objectMapper.writeValueAsString(
                new UserProfileCreationResult("reg-1", "user-1", false, "Constraint error"));
        consumer.consume(payload);

        verify(registrationCompensationService).compensateFailedRegistration(saga, "Constraint error");
        verifyNoInteractions(userRepository, notificationProducer);
    }

    @Test
    void consumesLateSuccessAfterTimeoutAndTriggersProfileDeletionCompensation() throws Exception {
        RegistrationSaga saga = RegistrationSaga.builder()
                .registrationId("reg-1")
                .userId("user-1")
                .status(RegistrationStatus.COMPENSATED)
                .build();
        when(registrationSagaRepository.findById("reg-1")).thenReturn(Optional.of(saga));

        String payload = objectMapper.writeValueAsString(new UserProfileCreationResult("reg-1", "user-1", true, null));
        consumer.consume(payload);

        verify(registrationCompensationService).compensateLateProfileCreation(eq("reg-1"), eq("user-1"), any());
        verifyNoInteractions(userRepository, notificationProducer);
    }
}
