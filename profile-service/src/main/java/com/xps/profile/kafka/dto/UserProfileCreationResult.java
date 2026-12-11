package com.xps.profile.kafka.dto;

public record UserProfileCreationResult(String registrationId, String userId, boolean success, String reason) {}
