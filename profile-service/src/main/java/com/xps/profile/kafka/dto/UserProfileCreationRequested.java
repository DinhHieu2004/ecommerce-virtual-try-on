package com.xps.profile.kafka.dto;

import java.time.LocalDate;

public record UserProfileCreationRequested(
        String registrationId,
        String userId,
        String username,
        String email,
        String firstName,
        String lastName,
        LocalDate dob,
        String city) {}
