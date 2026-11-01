package com.xps.profile.kafka.dto;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class FollowEvent {
    String followerId;
    String followedId;
    String action; // FOLLOW, UNFOLLOW
}
