package com.xps.order.controllers;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.xps.order.dto.ApiResponse;
import com.xps.order.dto.responses.AdminDashboardResponse;
import com.xps.order.dto.responses.DashboardAnalyticsResponse;
import com.xps.order.services.OrderService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/admin/dashboard")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AdminDashboardController {
    OrderService orderService;

    @GetMapping
    @PreAuthorize("hasAuthority('DASHBOARD_VIEW')")
    ApiResponse<AdminDashboardResponse> getDashboard() {
        return ApiResponse.<AdminDashboardResponse>builder()
                .result(orderService.getAdminDashboard())
                .build();
    }

    @GetMapping("/analytics")
    @PreAuthorize("hasAuthority('DASHBOARD_VIEW')")
    ApiResponse<DashboardAnalyticsResponse> getAnalytics(
            @RequestParam(value = "from", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
                    LocalDate from,
            @RequestParam(value = "to", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ApiResponse.<DashboardAnalyticsResponse>builder()
                .result(orderService.getAdminDashboardAnalytics(from, to))
                .build();
    }
}
