package com.xps.identity.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.xps.identity.dto.request.ApiResponse;
import com.xps.identity.dto.request.UserRolesUpdateRequest;
import com.xps.identity.dto.request.UserStatusUpdateRequest;
import com.xps.identity.dto.response.PageResponse;
import com.xps.identity.dto.response.UserResponse;
import com.xps.identity.entity.UserStatus;
import com.xps.identity.service.UserService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/admin/users")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@PreAuthorize("hasAuthority('USER_VIEW')")
public class AdminUserController {
    UserService userService;

    @GetMapping
    ApiResponse<PageResponse<UserResponse>> getUsers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) UserStatus status,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.<PageResponse<UserResponse>>builder()
                .result(userService.getAdminUsers(search, role, status, page, size))
                .build();
    }

    @GetMapping("/{userId}")
    ApiResponse<UserResponse> getUser(@PathVariable String userId) {
        return ApiResponse.<UserResponse>builder()
                .result(userService.getAdminUser(userId))
                .build();
    }

    @PatchMapping("/{userId}/status")
    @PreAuthorize("hasAuthority('USER_LOCK')")
    ApiResponse<UserResponse> updateStatus(@PathVariable String userId, @RequestBody UserStatusUpdateRequest request) {
        return ApiResponse.<UserResponse>builder()
                .result(userService.updateUserStatus(userId, request.getStatus()))
                .build();
    }

    @PatchMapping("/{userId}/roles")
    @PreAuthorize("hasAuthority('ROLE_ASSIGN')")
    ApiResponse<UserResponse> updateRoles(@PathVariable String userId, @RequestBody UserRolesUpdateRequest request) {
        return ApiResponse.<UserResponse>builder()
                .result(userService.updateUserRoles(userId, request.getRoles()))
                .build();
    }
}
