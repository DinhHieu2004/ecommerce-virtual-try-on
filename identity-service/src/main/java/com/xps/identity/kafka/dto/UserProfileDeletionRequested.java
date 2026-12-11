package com.xps.identity.kafka.dto;

import lombok.Builder;

@Builder
public record UserProfileDeletionRequested(String registrationId, String userId, String reason) {}
