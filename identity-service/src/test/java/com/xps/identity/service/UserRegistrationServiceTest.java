package com.xps.identity.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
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

import com.xps.identity.dto.request.ApiResponse;
import com.xps.identity.dto.request.ProfileCreationRequest;
import com.xps.identity.dto.request.UserCreationRequest;
import com.xps.identity.dto.response.UserProfileResponse;
import com.xps.identity.dto.response.UserResponse;
import com.xps.identity.entity.User;
import com.xps.identity.entity.UserStatus;
import com.xps.identity.exception.AppException;
import com.xps.identity.kafka.producer.NotificationProducer;
import com.xps.identity.mapper.ProfileMapper;
import com.xps.identity.mapper.UserMapper;
import com.xps.identity.repository.RoleRepository;
import com.xps.identity.repository.UserRepository;
import com.xps.identity.repository.httpclient.ProfileClient;

@ExtendWith(MockitoExtension.class)
class UserRegistrationServiceTest {

    @Mock
    UserRepository userRepository;

    @Mock
    RoleRepository roleRepository;

    @Mock
    UserMapper userMapper;

    @Mock
    ProfileMapper profileMapper;

    @Mock
    PasswordEncoder passwordEncoder;

    @Mock
    ProfileClient profileClient;

    @Mock
    NotificationProducer notificationProducer;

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
    void profileFailureKeepsNewIdentityInactive() {
        User user = user(UserStatus.ACTIVE);
        when(userRepository.findByUsernameOrEmail("buyer", "buyer@example.com")).thenReturn(Optional.empty());
        when(userMapper.toUser(request)).thenReturn(user);
        when(passwordEncoder.encode("password")).thenReturn("encoded");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(profileMapper.toProfileCreationRequest(request)).thenReturn(new ProfileCreationRequest());
        when(profileClient.createProfile(any()))
                .thenReturn(ApiResponse.<UserProfileResponse>builder().code(500).build());

        assertThrows(AppException.class, () -> userService.createUser(request));

        assertEquals(UserStatus.INACTIVE, user.getStatus());
    }

    @Test
    void retryCompletesPendingProfileAndReturnsIdentityId() {
        User pending = user(UserStatus.INACTIVE);
        when(userRepository.findByUsernameOrEmail("buyer", "buyer@example.com")).thenReturn(Optional.of(pending));
        when(profileMapper.toProfileCreationRequest(request)).thenReturn(new ProfileCreationRequest());
        when(profileClient.createProfile(any()))
                .thenReturn(ApiResponse.<UserProfileResponse>builder()
                        .result(UserProfileResponse.builder()
                                .id("profile-9")
                                .userId("user-1")
                                .build())
                        .build());
        when(userRepository.save(pending)).thenReturn(pending);
        when(userMapper.toUserResponse(pending))
                .thenReturn(
                        UserResponse.builder().id("user-1").username("buyer").build());

        UserResponse response = userService.createUser(request);

        assertEquals("user-1", response.getId());
        assertEquals(UserStatus.ACTIVE, pending.getStatus());
        verify(notificationProducer).send(any());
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
