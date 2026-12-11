package com.xps.identity.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.HashSet;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.xps.identity.dto.request.UserCreationRequest;
import com.xps.identity.dto.response.UserResponse;
import com.xps.identity.entity.RegistrationSaga;
import com.xps.identity.entity.RegistrationStatus;
import com.xps.identity.entity.User;
import com.xps.identity.entity.UserStatus;
import com.xps.identity.mapper.UserMapper;
import com.xps.identity.repository.RegistrationSagaRepository;
import com.xps.identity.repository.RoleRepository;
import com.xps.identity.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class UserRegistrationServiceTest {

    @Mock
    UserRepository userRepository;

    @Mock
    RoleRepository roleRepository;

    @Mock
    UserMapper userMapper;

    @Mock
    PasswordEncoder passwordEncoder;

    @Mock
    RegistrationSagaRepository registrationSagaRepository;

    @Mock
    OutboxService outboxService;

    @InjectMocks
    UserService userService;

    private UserCreationRequest request;

    @BeforeEach
    void setUp() {
        request = UserCreationRequest.builder()
                .username("buyer")
                .email("buyer@example.com")
                .password("password")
                .build();
    }

    @Test
    void registrationPersistsInactiveIdentityAndQueuesProfileCreation() {
        User user = user(UserStatus.ACTIVE);
        when(userRepository.findByUsernameOrEmail("buyer", "buyer@example.com")).thenReturn(Optional.empty());
        when(userMapper.toUser(request)).thenReturn(user);
        when(passwordEncoder.encode("password")).thenReturn("encoded");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(registrationSagaRepository.findByUserId("user-1")).thenReturn(Optional.empty());
        when(registrationSagaRepository.save(any(RegistrationSaga.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(userMapper.toUserResponse(user))
                .thenReturn(UserResponse.builder().id("user-1").build());

        userService.createUser(request);

        assertEquals(UserStatus.INACTIVE, user.getStatus());
        verify(outboxService).saveEvent(any(), any(), any(), any(), any(), any());
    }

    @Test
    void retryKeepsPendingRegistrationAndQueuesProfileCreation() {
        User pending = user(UserStatus.INACTIVE);
        when(userRepository.findByUsernameOrEmail("buyer", "buyer@example.com")).thenReturn(Optional.of(pending));
        when(registrationSagaRepository.findByUserId("user-1"))
                .thenReturn(Optional.of(RegistrationSaga.builder()
                        .registrationId("registration-1")
                        .userId("user-1")
                        .status(RegistrationStatus.PENDING_PROFILE)
                        .build()));
        when(userMapper.toUserResponse(pending))
                .thenReturn(
                        UserResponse.builder().id("user-1").username("buyer").build());

        UserResponse response = userService.createUser(request);

        assertEquals("user-1", response.getId());
        assertEquals(UserStatus.INACTIVE, pending.getStatus());
        verify(outboxService).saveEvent(any(), any(), any(), any(), any(), any());
    }

    @Test
    void retryResetsFailedSagaAndQueuesProfileCreationIfInactiveUserStillExists() {
        User pending = user(UserStatus.INACTIVE);
        RegistrationSaga failedSaga = RegistrationSaga.builder()
                .registrationId("registration-1")
                .userId("user-1")
                .status(RegistrationStatus.PROFILE_FAILED)
                .failureReason("Previous error")
                .build();
        when(userRepository.findByUsernameOrEmail("buyer", "buyer@example.com")).thenReturn(Optional.of(pending));
        when(registrationSagaRepository.findByUserId("user-1")).thenReturn(Optional.of(failedSaga));
        when(registrationSagaRepository.save(any(RegistrationSaga.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(userMapper.toUserResponse(pending))
                .thenReturn(
                        UserResponse.builder().id("user-1").username("buyer").build());

        UserResponse response = userService.createUser(request);

        assertEquals("user-1", response.getId());
        assertEquals(RegistrationStatus.PENDING_PROFILE, failedSaga.getStatus());
        assertNull(failedSaga.getFailureReason());
        verify(outboxService).saveEvent(any(), any(), any(), any(), any(), any());
    }

    private User user(UserStatus status) {
        return User.builder()
                .id("user-1")
                .username("buyer")
                .email("buyer@example.com")
                .status(status)
                .roles(new HashSet<>())
                .build();
    }
}
