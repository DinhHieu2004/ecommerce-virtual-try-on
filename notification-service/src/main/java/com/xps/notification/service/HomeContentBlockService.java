package com.xps.notification.service;

import java.time.Instant;
import java.util.List;

import org.springframework.stereotype.Service;

import com.xps.notification.dto.request.HomeContentBlockRequest;
import com.xps.notification.dto.response.HomeContentBlockResponse;
import com.xps.notification.entity.HomeContentBlock;
import com.xps.notification.entity.NotificationMessageStatus;
import com.xps.notification.exception.AppException;
import com.xps.notification.exception.ErrorCode;
import com.xps.notification.repository.HomeContentBlockRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class HomeContentBlockService {
    HomeContentBlockRepository repository;

    public List<HomeContentBlockResponse> list() {
        return repository.findAllByOrderBySortOrderAscCreatedAtDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    public List<HomeContentBlockResponse> listActive() {
        return repository.findByStatusOrderBySortOrderAscCreatedAtDesc(NotificationMessageStatus.ACTIVE).stream()
                .map(this::toResponse)
                .toList();
    }

    public HomeContentBlockResponse detail(String id) {
        return toResponse(find(id));
    }

    public HomeContentBlockResponse create(HomeContentBlockRequest request) {
        HomeContentBlock block = HomeContentBlock.builder().build();
        apply(block, request, true);
        block.setStatus(NotificationMessageStatus.ACTIVE);
        return toResponse(repository.save(block));
    }

    public HomeContentBlockResponse update(String id, HomeContentBlockRequest request) {
        HomeContentBlock block = find(id);
        apply(block, request, false);
        return toResponse(repository.save(block));
    }

    public HomeContentBlockResponse activate(String id) {
        HomeContentBlock block = find(id);
        block.setStatus(NotificationMessageStatus.ACTIVE);
        block.setUpdatedAt(Instant.now());
        return toResponse(repository.save(block));
    }

    public HomeContentBlockResponse deactivate(String id) {
        HomeContentBlock block = find(id);
        block.setStatus(NotificationMessageStatus.DISABLED);
        block.setUpdatedAt(Instant.now());
        return toResponse(repository.save(block));
    }

    public void delete(String id) {
        repository.delete(find(id));
    }

    private HomeContentBlock find(String id) {
        return repository.findById(id).orElseThrow(() -> new AppException(ErrorCode.HOME_CONTENT_BLOCK_NOT_FOUND));
    }

    private void apply(HomeContentBlock block, HomeContentBlockRequest request, boolean create) {
        block.setBlockKey(request.getBlockKey().trim());
        block.setTitle(request.getTitle().trim());
        block.setSubtitle(request.getSubtitle());
        block.setBody(request.getBody());
        block.setImageUrl(request.getImageUrl());
        block.setTargetUrl(request.getTargetUrl());
        block.setSortOrder(request.getSortOrder() == null ? 100 : request.getSortOrder());
        Instant now = Instant.now();
        block.setUpdatedAt(now);
        if (create || block.getCreatedAt() == null) {
            block.setCreatedAt(now);
        }
    }

    private HomeContentBlockResponse toResponse(HomeContentBlock block) {
        return HomeContentBlockResponse.builder()
                .id(block.getId())
                .blockKey(block.getBlockKey())
                .title(block.getTitle())
                .subtitle(block.getSubtitle())
                .body(block.getBody())
                .imageUrl(block.getImageUrl())
                .targetUrl(block.getTargetUrl())
                .sortOrder(block.getSortOrder())
                .status(block.getStatus())
                .createdAt(block.getCreatedAt())
                .updatedAt(block.getUpdatedAt())
                .build();
    }
}
