package com.xps.chat.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;

import com.xps.chat.dto.ApiResponse;
import com.xps.chat.dto.request.ConversationRequest;
import com.xps.chat.dto.response.ConversationResponse;
import com.xps.chat.service.ConversationService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequiredArgsConstructor
@RequestMapping("conversations")
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ConversationController {
    ConversationService conversationService;

    @PostMapping("/create")
    ApiResponse<ConversationResponse> createConversation(@RequestBody @Valid ConversationRequest request) {
        return ApiResponse.<ConversationResponse>builder()
                .result(conversationService.create(request))
                .build();
    }

    @GetMapping("/my-conversations")
    ApiResponse<List<ConversationResponse>> myConversations() {
        return ApiResponse.<List<ConversationResponse>>builder()
                .result(conversationService.myConversations())
                .build();
    }

    @PostMapping("/{conversationId}/read")
    ApiResponse<ConversationResponse> markAsRead(@PathVariable String conversationId) {
        return ApiResponse.<ConversationResponse>builder()
                .result(conversationService.markAsRead(conversationId))
                .build();
    }
}
