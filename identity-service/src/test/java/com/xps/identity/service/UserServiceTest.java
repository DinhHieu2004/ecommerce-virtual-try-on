package com.xps.identity.service;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

import java.util.HashSet;
import java.util.Optional;

import org.assertj.core.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.TestPropertySource;

import com.xps.identity.entity.User;
import com.xps.identity.entity.UserStatus;
import com.xps.identity.exception.AppException;
import com.xps.identity.repository.UserRepository;

@SpringBootTest
@TestPropertySource("/test.properties")
class UserServiceTest {
    @Autowired
    UserService userService;

    @MockBean
    UserRepository userRepository;

    User user;

    @BeforeEach
    void initData() {
        user = User.builder()
                .id("cf0600f538b3")
                .username("john")
                .email("john@example.com")
                .status(UserStatus.ACTIVE)
                .roles(new HashSet<>())
                .build();
    }

    @Test
    @WithMockUser(username = "cf0600f538b3")
    void getMyInfoValid() {
        when(userRepository.findById("cf0600f538b3")).thenReturn(Optional.of(user));

        var response = userService.getMyInfo();

        Assertions.assertThat(response.getUsername()).isEqualTo("john");
        Assertions.assertThat(response.getId()).isEqualTo("cf0600f538b3");
    }

    @Test
    @WithMockUser(username = "missing-user")
    void getMyInfoMissingUser() {
        when(userRepository.findById("missing-user")).thenReturn(Optional.empty());

        AppException exception = assertThrows(AppException.class, () -> userService.getMyInfo());

        Assertions.assertThat(exception.getErrorCode().getCode()).isEqualTo(1005);
    }
}
