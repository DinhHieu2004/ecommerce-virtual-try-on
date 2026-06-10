package com.xps.notification.service;

import java.time.Instant;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.notification.dto.request.NotificationMessageRequest;
import com.xps.notification.dto.response.NotificationMessageResponse;
import com.xps.notification.entity.NotificationMessage;
import com.xps.notification.entity.NotificationMessageStatus;
import com.xps.notification.exception.AppException;
import com.xps.notification.exception.ErrorCode;
import com.xps.notification.repository.NotificationMessageRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class NotificationMessageService {
    NotificationMessageRepository repository;

    public List<NotificationMessageResponse> list() {
        return repository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    public List<NotificationMessageResponse> listActive() {
        return repository.findByStatusOrderByCreatedAtDesc(NotificationMessageStatus.ACTIVE).stream()
                .map(this::toResponse)
                .toList();
    }

    public NotificationMessageResponse detail(String id) {
        return toResponse(find(id));
    }

    @Transactional
    public NotificationMessageResponse create(NotificationMessageRequest request) {
        NotificationMessage message = NotificationMessage.builder().build();
        apply(message, request, true);
        return toResponse(repository.save(message));
    }

    @Transactional
    public NotificationMessageResponse update(String id, NotificationMessageRequest request) {
        NotificationMessage message = find(id);
        apply(message, request, false);
        return toResponse(repository.save(message));
    }

    @Transactional
    public NotificationMessageResponse activate(String id) {
        NotificationMessage message = find(id);
        message.setStatus(NotificationMessageStatus.ACTIVE);
        message.setUpdatedAt(Instant.now());
        return toResponse(repository.save(message));
    }

    @Transactional
    public NotificationMessageResponse deactivate(String id) {
        NotificationMessage message = find(id);
        message.setStatus(NotificationMessageStatus.DISABLED);
        message.setUpdatedAt(Instant.now());
        return toResponse(repository.save(message));
    }

    @Transactional
    public void delete(String id) {
        repository.delete(find(id));
    }

    private NotificationMessage find(String id) {
        return repository.findById(id).orElseThrow(() -> new AppException(ErrorCode.NOTIFICATION_MESSAGE_NOT_FOUND));
    }

    private void apply(NotificationMessage message, NotificationMessageRequest request, boolean create) {
        message.setTitle(request.getTitle().trim());
        message.setBody(request.getBody().trim());
        message.setTargetUrl(request.getTargetUrl());
        Instant now = Instant.now();
        message.setUpdatedAt(now);
        if (create || message.getCreatedAt() == null) {
            message.setCreatedAt(now);
        }
        if (create) {
            message.setStatus(NotificationMessageStatus.DRAFT);
        }
    }

    private NotificationMessageResponse toResponse(NotificationMessage message) {
        return NotificationMessageResponse.builder()
                .id(message.getId())
                .title(message.getTitle())
                .body(message.getBody())
                .targetUrl(message.getTargetUrl())
                .status(message.getStatus())
                .createdAt(message.getCreatedAt())
                .updatedAt(message.getUpdatedAt())
                .build();
    }
}
