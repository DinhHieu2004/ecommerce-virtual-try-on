package com.xps.chat.controller;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;

import com.xps.chat.dto.ApiResponse;
import com.xps.chat.dto.request.AiChatRequest;
import com.xps.chat.dto.response.AiChatResponse;
import com.xps.chat.service.AiChatService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequiredArgsConstructor
@RequestMapping("ai")
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AiChatController {
    AiChatService aiChatService;

    @PostMapping("/message")
    ApiResponse<AiChatResponse> sendMessage(@RequestBody @Valid AiChatRequest request) {
        return ApiResponse.<AiChatResponse>builder()
                .result(aiChatService.sendMessage(request))
                .build();
    }
}
