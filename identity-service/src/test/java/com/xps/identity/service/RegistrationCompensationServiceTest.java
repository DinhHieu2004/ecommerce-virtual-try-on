package com.xps.identity.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.xps.identity.entity.RegistrationSaga;
import com.xps.identity.entity.RegistrationStatus;
import com.xps.identity.entity.User;
import com.xps.identity.entity.UserStatus;
import com.xps.identity.kafka.dto.UserProfileDeletionRequested;
import com.xps.identity.kafka.producer.NotificationProducer;
import com.xps.identity.repository.OutboxEventRepository;
import com.xps.identity.repository.RegistrationSagaRepository;
import com.xps.identity.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class RegistrationCompensationServiceTest {

    @Mock
    UserRepository userRepository;

    @Mock
    RegistrationSagaRepository registrationSagaRepository;

    @Mock
    OutboxEventRepository outboxEventRepository;

    @Mock
    OutboxService outboxService;

    @Mock
    NotificationProducer notificationProducer;

    @InjectMocks
    RegistrationCompensationService compensationService;

    @Test
    void compensateFailedRegistrationDeletesInactiveUserAndMarksSagaFailed() {
        User user = User.builder()
                .id("user-1")
                .username("buyer")
                .email("buyer@example.com")
                .status(UserStatus.INACTIVE)
                .build();
        RegistrationSaga saga = RegistrationSaga.builder()
                .registrationId("reg-1")
                .userId("user-1")
                .status(RegistrationStatus.PENDING_PROFILE)
                .build();
        when(userRepository.findById("user-1")).thenReturn(Optional.of(user));

        compensationService.compensateFailedRegistration(saga, "Neo4j unavailable");

        verify(userRepository).delete(user);
        verify(outboxEventRepository)
                .markDeadPendingByCorrelationIdAndType("reg-1", "USER_PROFILE_CREATION_REQUESTED", "Neo4j unavailable");
        verify(registrationSagaRepository).save(saga);
        verify(notificationProducer).send(any());
        verifyNoInteractions(outboxService);
        assertEquals(RegistrationStatus.PROFILE_FAILED, saga.getStatus());
        assertEquals("Neo4j unavailable", saga.getFailureReason());
    }

    @Test
    void compensateFailedRegistrationIgnoresCompletedSaga() {
        RegistrationSaga saga = RegistrationSaga.builder()
                .registrationId("reg-1")
                .userId("user-1")
                .status(RegistrationStatus.PROFILE_CREATED)
                .build();

        compensationService.compensateFailedRegistration(saga, "Late error");

        verifyNoInteractions(userRepository, outboxEventRepository, registrationSagaRepository, outboxService);
    }

    @Test
    void compensateFailedRegistrationRefusesToDeleteActiveUser() {
        User activeUser = User.builder()
                .id("user-1")
                .username("buyer")
                .email("buyer@example.com")
                .status(UserStatus.ACTIVE)
                .build();
        RegistrationSaga saga = RegistrationSaga.builder()
                .registrationId("reg-1")
                .userId("user-1")
                .status(RegistrationStatus.PENDING_PROFILE)
                .build();
        when(userRepository.findById("user-1")).thenReturn(Optional.of(activeUser));

        compensationService.compensateFailedRegistration(saga, "Erroneous failure");

        verify(userRepository, never()).delete(any());
        verify(registrationSagaRepository, never()).save(any());
    }

    @Test
    void compensateTimedOutRegistrationDeletesInactiveUserAndQueuesProfileDeletion() {
        User user = User.builder()
                .id("user-1")
                .username("buyer")
                .email("buyer@example.com")
                .status(UserStatus.INACTIVE)
                .build();
        RegistrationSaga saga = RegistrationSaga.builder()
                .registrationId("reg-1")
                .userId("user-1")
                .status(RegistrationStatus.PENDING_PROFILE)
                .build();
        when(registrationSagaRepository.findById("reg-1")).thenReturn(Optional.of(saga));
        when(userRepository.findById("user-1")).thenReturn(Optional.of(user));

        compensationService.compensateTimedOutRegistration("reg-1", "Profile creation timed out");

        verify(userRepository).delete(user);
        verify(outboxEventRepository)
                .markDeadPendingByCorrelationIdAndType(
                        "reg-1", "USER_PROFILE_CREATION_REQUESTED", "Profile creation timed out");
        verify(outboxService)
                .saveEvent(
                        eq("user-profile-deletion-requested"),
                        eq("reg-1"),
                        eq("USER"),
                        eq("user-1"),
                        eq("USER_PROFILE_DELETION_REQUESTED"),
                        any(UserProfileDeletionRequested.class));
        assertEquals(RegistrationStatus.COMPENSATED, saga.getStatus());
    }
}
