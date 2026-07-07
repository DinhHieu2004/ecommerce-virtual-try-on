package com.xps.identity.dto.response;

import java.util.Set;

import com.xps.identity.entity.UserStatus;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class UserResponse {
    String id;
    String username;
    String email;
    boolean emailVerified;
    UserStatus status;
    Set<RoleResponse> roles;
    Set<String> permissions;
}
