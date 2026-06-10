package com.xps.notification.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.xps.notification.dto.ApiResponse;
import com.xps.notification.dto.response.NotificationMessageResponse;
import com.xps.notification.service.NotificationMessageService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/notifications")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class NotificationMessageController {
    NotificationMessageService service;

    @GetMapping("/active")
    ApiResponse<List<NotificationMessageResponse>> listActive() {
        return ApiResponse.<List<NotificationMessageResponse>>builder()
                .result(service.listActive())
                .build();
    }
}
