package com.xps.profile.entity;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.neo4j.core.schema.*;
import org.springframework.data.neo4j.core.support.UUIDStringGenerator;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Node("user_profile")
public class UserProfile {
    @Id
    @GeneratedValue(generatorClass = UUIDStringGenerator.class)
    String id;

    @Property("userId")
    String userId;

    String avatar;

    String username;
    String email;

    String firstName;
    String lastName;
    LocalDate dob;
    String city;

    @Relationship(type = "HAS_ADDRESS", direction = Relationship.Direction.OUTGOING)
    List<Address> addresses;

    @Relationship(type = "FOLLOWS", direction = Relationship.Direction.OUTGOING)
    List<UserProfile> following;
}
