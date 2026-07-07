package com.xps.product.service;

import org.springframework.stereotype.Service;

import com.xps.product.dto.response.UserProfileResponse;
import com.xps.product.repository.httpClient.ProfileClient;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ReviewerDisplayService {

    ProfileClient profileClient;

    public String resolveDisplayName(String userId) {
        if (userId == null || userId.isBlank()) {
            return null;
        }

        try {
            var response = profileClient.getProfile(userId);
            UserProfileResponse profile = response != null ? response.getResult() : null;
            if (profile == null) {
                return userId;
            }

            String fullName = join(profile.getFirstName(), profile.getLastName());
            if (fullName != null) {
                return fullName;
            }

            if (profile.getUsername() != null && !profile.getUsername().isBlank()) {
                return profile.getUsername();
            }
        } catch (Exception ignored) {
            // Fallback to user id when profile lookup is unavailable.
        }

        return userId;
    }

    private String join(String firstName, String lastName) {
        String first = firstName == null ? "" : firstName.trim();
        String last = lastName == null ? "" : lastName.trim();
        String combined = (first + " " + last).trim();
        return combined.isBlank() ? null : combined;
    }
}
