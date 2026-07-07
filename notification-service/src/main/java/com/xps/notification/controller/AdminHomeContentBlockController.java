package com.xps.notification.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.xps.notification.dto.ApiResponse;
import com.xps.notification.dto.request.HomeContentBlockRequest;
import com.xps.notification.dto.response.HomeContentBlockResponse;
import com.xps.notification.service.HomeContentBlockService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequiredArgsConstructor
@RequestMapping("/admin/home-content")
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AdminHomeContentBlockController {
    HomeContentBlockService service;

    @GetMapping
    ApiResponse<List<HomeContentBlockResponse>> list() {
        return ApiResponse.<List<HomeContentBlockResponse>>builder()
                .result(service.list())
                .build();
    }

    @GetMapping("/{id}")
    ApiResponse<HomeContentBlockResponse> detail(@PathVariable String id) {
        return ApiResponse.<HomeContentBlockResponse>builder()
                .result(service.detail(id))
                .build();
    }

    @PostMapping
    ApiResponse<HomeContentBlockResponse> create(@RequestBody @Valid HomeContentBlockRequest request) {
        return ApiResponse.<HomeContentBlockResponse>builder()
                .result(service.create(request))
                .build();
    }

    @PutMapping("/{id}")
    ApiResponse<HomeContentBlockResponse> update(
            @PathVariable String id, @RequestBody @Valid HomeContentBlockRequest request) {
        return ApiResponse.<HomeContentBlockResponse>builder()
                .result(service.update(id, request))
                .build();
    }

    @PostMapping("/{id}/activate")
    ApiResponse<HomeContentBlockResponse> activate(@PathVariable String id) {
        return ApiResponse.<HomeContentBlockResponse>builder()
                .result(service.activate(id))
                .build();
    }

    @PostMapping("/{id}/deactivate")
    ApiResponse<HomeContentBlockResponse> deactivate(@PathVariable String id) {
        return ApiResponse.<HomeContentBlockResponse>builder()
                .result(service.deactivate(id))
                .build();
    }

    @DeleteMapping("/{id}")
    ApiResponse<Void> delete(@PathVariable String id) {
        service.delete(id);
        return ApiResponse.<Void>builder().build();
    }
}
