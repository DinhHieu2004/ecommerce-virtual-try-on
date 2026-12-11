package com.xps.profile.kafka.dto;

public record UserProfileDeletionRequested(String registrationId, String userId, String reason) {}
