package com.xps.notification.service;

import java.time.Instant;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.xps.notification.dto.request.BannerRequest;
import com.xps.notification.dto.response.BannerResponse;
import com.xps.notification.dto.response.FileResponse;
import com.xps.notification.entity.Banner;
import com.xps.notification.entity.NotificationMessageStatus;
import com.xps.notification.exception.AppException;
import com.xps.notification.exception.ErrorCode;
import com.xps.notification.repository.BannerRepository;
import com.xps.notification.repository.httpclient.FileClient;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class BannerService {
    BannerRepository repository;
    FileClient fileClient;

    public List<BannerResponse> list() {
        return repository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    public List<BannerResponse> listActive() {
        return repository.findByStatusOrderByCreatedAtDesc(NotificationMessageStatus.ACTIVE).stream()
                .map(this::toResponse)
                .toList();
    }

    public BannerResponse detail(String id) {
        return toResponse(find(id));
    }

    public FileResponse uploadImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
        }

        var response = fileClient.uploadMedia(file);
        if (response == null || response.getCode() != 1000 || response.getResult() == null) {
            throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
        }

        return response.getResult();
    }

    @Transactional
    public BannerResponse create(BannerRequest request) {
        Banner banner = Banner.builder().build();
        apply(banner, request, true);
        banner.setStatus(NotificationMessageStatus.ACTIVE);
        return toResponse(repository.save(banner));
    }

    @Transactional
    public BannerResponse update(String id, BannerRequest request) {
        Banner banner = find(id);
        apply(banner, request, false);
        return toResponse(repository.save(banner));
    }

    @Transactional
    public BannerResponse activate(String id) {
        Banner banner = find(id);
        banner.setStatus(NotificationMessageStatus.ACTIVE);
        banner.setUpdatedAt(Instant.now());
        return toResponse(repository.save(banner));
    }

    @Transactional
    public BannerResponse deactivate(String id) {
        Banner banner = find(id);
        banner.setStatus(NotificationMessageStatus.DISABLED);
        banner.setUpdatedAt(Instant.now());
        return toResponse(repository.save(banner));
    }

    @Transactional
    public void delete(String id) {
        repository.delete(find(id));
    }

    private Banner find(String id) {
        return repository.findById(id).orElseThrow(() -> new AppException(ErrorCode.BANNER_NOT_FOUND));
    }

    private void apply(Banner banner, BannerRequest request, boolean create) {
        banner.setImageUrl(request.getImageUrl().trim());
        banner.setTargetUrl(request.getTargetUrl());
        Instant now = Instant.now();
        banner.setUpdatedAt(now);
        if (create || banner.getCreatedAt() == null) {
            banner.setCreatedAt(now);
        }
    }

    private BannerResponse toResponse(Banner banner) {
        return BannerResponse.builder()
                .id(banner.getId())
                .imageUrl(banner.getImageUrl())
                .targetUrl(banner.getTargetUrl())
                .status(banner.getStatus())
                .createdAt(banner.getCreatedAt())
                .updatedAt(banner.getUpdatedAt())
                .build();
    }
}
