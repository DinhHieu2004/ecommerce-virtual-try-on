package com.xps.identity.entity;

import java.time.Instant;

import jakarta.persistence.*;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Entity
@Table(
        name = "registration_sagas",
        uniqueConstraints = @UniqueConstraint(name = "uk_registration_sagas_user", columnNames = "user_id"))
public class RegistrationSaga {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String registrationId;

    @Column(name = "user_id", nullable = false, updatable = false)
    String userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    RegistrationStatus status;

    @Column(length = 1000)
    String failureReason;

    @Column(nullable = false, updatable = false)
    Instant createdAt;

    @Column(nullable = false)
    Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}
