package com.xps.profile.controller;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import com.xps.profile.dto.ApiResponse;
import com.xps.profile.dto.request.ProfileCreationRequest;
import com.xps.profile.dto.response.UserProfileResponse;
import com.xps.profile.service.InternalApiKeyService;
import com.xps.profile.service.UserProfileService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class InternalUserProfileController {
    UserProfileService userProfileService;
    InternalApiKeyService internalApiKeyService;

    @PostMapping("/internal/users")
    ApiResponse<UserProfileResponse> createProfile(
            @RequestHeader(name = "X-Internal-Api-Key", required = false) String internalApiKey,
            @Valid @RequestBody ProfileCreationRequest request) {
        internalApiKeyService.requireValid(internalApiKey);
        return ApiResponse.<UserProfileResponse>builder()
                .result(userProfileService.createProfile(request))
                .build();
    }

    @GetMapping("/internal/users/{userId}")
    ApiResponse<UserProfileResponse> getProfile(
            @RequestHeader(name = "X-Internal-Api-Key", required = false) String internalApiKey,
            @PathVariable String userId) {
        internalApiKeyService.requireValid(internalApiKey);
        return ApiResponse.<UserProfileResponse>builder()
                .result(userProfileService.getByUserId(userId))
                .build();
    }
}
