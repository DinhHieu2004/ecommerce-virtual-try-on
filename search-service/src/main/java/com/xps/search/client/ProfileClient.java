package com.xps.search.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;

import com.xps.search.dto.ApiResponse;

@FeignClient(name = "profile-service", url = "${app.services.profile.url}")
public interface ProfileClient {
    @GetMapping("/follow/following")
    ApiResponse<List<Object>> getFollowing(); // Using Object for now to avoid creating too many DTOs in search-service
}
