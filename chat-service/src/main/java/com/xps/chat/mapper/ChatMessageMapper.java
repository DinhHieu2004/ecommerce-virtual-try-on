package com.xps.chat.mapper;

import java.util.List;

import org.mapstruct.Mapper;

import com.xps.chat.dto.request.ChatMessageRequest;
import com.xps.chat.dto.response.ChatMessageResponse;
import com.xps.chat.entity.ChatMessage;

@Mapper(componentModel = "spring")
public interface ChatMessageMapper {
    ChatMessageResponse toChatMessageResponse(ChatMessage chatMessage);

    ChatMessage toChatMessage(ChatMessageRequest request);

    List<ChatMessageResponse> toChatMessageResponses(List<ChatMessage> chatMessages);
}
