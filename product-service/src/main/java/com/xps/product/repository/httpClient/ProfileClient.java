package com.xps.product.repository.httpClient;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.xps.product.configuration.FeignConfiguration;
import com.xps.product.dto.ApiResponse;
import com.xps.product.dto.response.UserProfileResponse;

@FeignClient(name = "profile-service", url = "${app.services.profile.url}", configuration = FeignConfiguration.class)
public interface ProfileClient {

    @GetMapping("/internal/users/{userId}")
    ApiResponse<UserProfileResponse> getProfile(@PathVariable String userId);
}
