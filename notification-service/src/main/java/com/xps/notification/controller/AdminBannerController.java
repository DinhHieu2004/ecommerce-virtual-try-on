package com.xps.notification.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.xps.notification.dto.ApiResponse;
import com.xps.notification.dto.request.BannerRequest;
import com.xps.notification.dto.response.BannerResponse;
import com.xps.notification.dto.response.FileResponse;
import com.xps.notification.service.BannerService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/admin/banners")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@PreAuthorize("hasRole('ADMIN')")
public class AdminBannerController {
    BannerService service;

    @GetMapping
    ApiResponse<List<BannerResponse>> list() {
        return ApiResponse.<List<BannerResponse>>builder()
                .result(service.list())
                .build();
    }

    @GetMapping("/{id}")
    ApiResponse<BannerResponse> detail(@PathVariable String id) {
        return ApiResponse.<BannerResponse>builder().result(service.detail(id)).build();
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    ApiResponse<FileResponse> upload(@RequestParam("file") MultipartFile file) {
        return ApiResponse.<FileResponse>builder()
                .result(service.uploadImage(file))
                .build();
    }

    @PostMapping
    ApiResponse<BannerResponse> create(@RequestBody @Valid BannerRequest request) {
        return ApiResponse.<BannerResponse>builder()
                .result(service.create(request))
                .build();
    }

    @PutMapping("/{id}")
    ApiResponse<BannerResponse> update(@PathVariable String id, @RequestBody @Valid BannerRequest request) {
        return ApiResponse.<BannerResponse>builder()
                .result(service.update(id, request))
                .build();
    }

    @PostMapping("/{id}/activate")
    ApiResponse<BannerResponse> activate(@PathVariable String id) {
        return ApiResponse.<BannerResponse>builder()
                .result(service.activate(id))
                .build();
    }

    @PostMapping("/{id}/deactivate")
    ApiResponse<BannerResponse> deactivate(@PathVariable String id) {
        return ApiResponse.<BannerResponse>builder()
                .result(service.deactivate(id))
                .build();
    }

    @DeleteMapping("/{id}")
    ApiResponse<Void> delete(@PathVariable String id) {
        service.delete(id);
        return ApiResponse.<Void>builder().build();
    }
}
