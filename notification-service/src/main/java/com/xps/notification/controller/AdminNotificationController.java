package com.xps.notification.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.xps.notification.dto.ApiResponse;
import com.xps.notification.dto.request.NotificationMessageRequest;
import com.xps.notification.dto.response.NotificationMessageResponse;
import com.xps.notification.service.NotificationMessageService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/admin/notifications")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@PreAuthorize("hasRole('ADMIN')")
public class AdminNotificationController {
    NotificationMessageService service;

    @GetMapping
    ApiResponse<List<NotificationMessageResponse>> list() {
        return ApiResponse.<List<NotificationMessageResponse>>builder()
                .result(service.list())
                .build();
    }

    @GetMapping("/{id}")
    ApiResponse<NotificationMessageResponse> detail(@PathVariable String id) {
        return ApiResponse.<NotificationMessageResponse>builder()
                .result(service.detail(id))
                .build();
    }

    @PostMapping
    ApiResponse<NotificationMessageResponse> create(@RequestBody @Valid NotificationMessageRequest request) {
        return ApiResponse.<NotificationMessageResponse>builder()
                .result(service.create(request))
                .build();
    }

    @PutMapping("/{id}")
    ApiResponse<NotificationMessageResponse> update(
            @PathVariable String id, @RequestBody @Valid NotificationMessageRequest request) {
        return ApiResponse.<NotificationMessageResponse>builder()
                .result(service.update(id, request))
                .build();
    }

    @PostMapping("/{id}/activate")
    ApiResponse<NotificationMessageResponse> activate(@PathVariable String id) {
        return ApiResponse.<NotificationMessageResponse>builder()
                .result(service.activate(id))
                .build();
    }

    @PostMapping("/{id}/deactivate")
    ApiResponse<NotificationMessageResponse> deactivate(@PathVariable String id) {
        return ApiResponse.<NotificationMessageResponse>builder()
                .result(service.deactivate(id))
                .build();
    }

    @DeleteMapping("/{id}")
    ApiResponse<Void> delete(@PathVariable String id) {
        service.delete(id);
        return ApiResponse.<Void>builder().build();
    }
}
