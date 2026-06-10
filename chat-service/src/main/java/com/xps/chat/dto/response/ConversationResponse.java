package com.xps.chat.dto.response;

import java.time.Instant;
import java.util.List;

import com.xps.chat.entity.ParticipantInfo;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ConversationResponse {
    String id;
    String type; // GROUP, DIRECT
    String participantsHash;
    String conversationAvatar;
    String conversationName;
    List<ParticipantInfo> participants;
    Integer unreadCount;
    Instant lastReadAt;
    Instant createdDate;
    Instant modifiedDate;
}
