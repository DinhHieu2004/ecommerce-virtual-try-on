package com.xps.identity.kafka.dto;

import java.time.LocalDate;

import lombok.Builder;

@Builder
public record UserProfileCreationRequested(
        String registrationId,
        String userId,
        String username,
        String email,
        String firstName,
        String lastName,
        LocalDate dob,
        String city) {}
