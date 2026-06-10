package com.xps.notification.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.xps.notification.dto.ApiResponse;
import com.xps.notification.dto.response.BannerResponse;
import com.xps.notification.service.BannerService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/banners")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class BannerController {
    BannerService service;

    @GetMapping("/active")
    ApiResponse<List<BannerResponse>> listActive() {
        return ApiResponse.<List<BannerResponse>>builder()
                .result(service.listActive())
                .build();
    }
}
