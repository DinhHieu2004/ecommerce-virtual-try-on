package com.xps.chat.websocket;

import java.io.IOException;
import java.net.URI;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.chat.dto.request.ChatMessageRequest;
import com.xps.chat.dto.response.ChatMessageResponse;
import com.xps.chat.entity.Conversation;
import com.xps.chat.exception.AppException;
import com.xps.chat.exception.ErrorCode;
import com.xps.chat.repository.ConversationRepository;
import com.xps.chat.service.ChatMessageService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ChatWebSocketHandler extends TextWebSocketHandler {
    JwtDecoder jwtDecoder;
    ConversationRepository conversationRepository;
    ChatMessageService chatMessageService;
    ObjectMapper objectMapper;

    Map<String, Set<WebSocketSession>> sessionsByConversation = new ConcurrentHashMap<>();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String token = getQueryParameter(session.getUri(), "token");
        if (!StringUtils.hasText(token)) {
            session.close(new CloseStatus(CloseStatus.NOT_ACCEPTABLE.getCode(), "Missing token"));
            return;
        }

        Jwt jwt = jwtDecoder.decode(token);
        String userId = jwt.getSubject();
        String conversationId = getQueryParameter(session.getUri(), "conversationId");

        session.getAttributes().put("userId", userId);
        if (StringUtils.hasText(conversationId)) {
            ensureParticipant(userId, conversationId);
            session.getAttributes().put("conversationId", conversationId);
            sessionsByConversation
                    .computeIfAbsent(conversationId, ignored -> ConcurrentHashMap.newKeySet())
                    .add(session);
        }

        log.info("Chat websocket connected: userId={}, conversationId={}", userId, conversationId);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        String userId = (String) session.getAttributes().get("userId");
        if (!StringUtils.hasText(userId)) {
            session.close(new CloseStatus(CloseStatus.NOT_ACCEPTABLE.getCode(), "Unauthenticated session"));
            return;
        }

        ChatMessageRequest request = objectMapper.readValue(message.getPayload(), ChatMessageRequest.class);
        String conversationId = StringUtils.hasText(request.getConversationId())
                ? request.getConversationId()
                : (String) session.getAttributes().get("conversationId");

        if (!StringUtils.hasText(conversationId)) {
            session.sendMessage(new TextMessage("{\"error\":\"Missing conversationId\"}"));
            return;
        }

        ensureParticipant(userId, conversationId);
        session.getAttributes().put("conversationId", conversationId);
        sessionsByConversation
                .computeIfAbsent(conversationId, ignored -> ConcurrentHashMap.newKeySet())
                .add(session);

        ChatMessageResponse response = chatMessageService.create(
                userId,
                ChatMessageRequest.builder()
                        .conversationId(conversationId)
                        .message(request.getMessage())
                        .build());

        broadcast(conversationId, response);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        Object conversationId = session.getAttributes().get("conversationId");
        if (conversationId instanceof String conversationKey) {
            Set<WebSocketSession> sessions = sessionsByConversation.get(conversationKey);
            if (sessions != null) {
                sessions.remove(session);
                if (sessions.isEmpty()) {
                    sessionsByConversation.remove(conversationKey);
                }
            }
        }
    }

    private void broadcast(String conversationId, ChatMessageResponse response) throws IOException {
        Set<WebSocketSession> sessions = sessionsByConversation.get(conversationId);
        if (sessions == null || sessions.isEmpty()) {
            return;
        }

        for (WebSocketSession wsSession : sessions.toArray(WebSocketSession[]::new)) {
            if (wsSession.isOpen()) {
                String recipientUserId = (String) wsSession.getAttributes().get("userId");
                boolean isOwnMessage = response.getSender() != null
                        && response.getSender().getUserId() != null
                        && response.getSender().getUserId().equals(recipientUserId);
                String payload = objectMapper.writeValueAsString(
                        response.toBuilder().me(isOwnMessage).build());
                wsSession.sendMessage(new TextMessage(payload));
            } else {
                sessions.remove(wsSession);
            }
        }
    }

    private void ensureParticipant(String userId, String conversationId) {
        Conversation conversation = conversationRepository
                .findById(conversationId)
                .orElseThrow(() -> new AppException(ErrorCode.CONVERSATION_NOT_FOUND));

        boolean participantExists = conversation.getParticipants().stream()
                .anyMatch(participantInfo -> userId.equals(participantInfo.getUserId()));
        if (!participantExists) {
            throw new AppException(ErrorCode.CONVERSATION_NOT_FOUND);
        }
    }

    private String getQueryParameter(URI uri, String name) {
        if (uri == null || !StringUtils.hasText(uri.getQuery())) {
            return null;
        }

        for (String pair : uri.getQuery().split("&")) {
            String[] keyValue = pair.split("=", 2);
            if (keyValue.length == 2 && name.equals(keyValue[0])) {
                return keyValue[1];
            }
        }

        return null;
    }
}
