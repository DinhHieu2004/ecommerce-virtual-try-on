package com.xps.profile.dto.request;

import java.time.LocalDate;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProfileCreationRequest {
    @NotBlank
    String userId;

    @NotBlank
    String username;

    @NotBlank
    @Email
    String email;

    String firstName;
    String lastName;
    LocalDate dob;
    String city;
}
