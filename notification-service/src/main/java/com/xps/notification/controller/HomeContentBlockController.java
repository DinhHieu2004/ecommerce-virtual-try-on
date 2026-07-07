package com.xps.notification.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.xps.notification.dto.ApiResponse;
import com.xps.notification.dto.response.HomeContentBlockResponse;
import com.xps.notification.service.HomeContentBlockService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequiredArgsConstructor
@RequestMapping("/home-content")
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class HomeContentBlockController {
    HomeContentBlockService service;

    @GetMapping("/active")
    ApiResponse<List<HomeContentBlockResponse>> listActive() {
        return ApiResponse.<List<HomeContentBlockResponse>>builder()
                .result(service.listActive())
                .build();
    }
}
