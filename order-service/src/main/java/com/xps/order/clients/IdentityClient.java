package com.xps.order.clients;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import com.xps.order.configuration.AuthenticationRequestInterceptor;
import com.xps.order.dto.identity.UserResponse;
import com.xps.order.dto.responses.IdentityPageResponse;
import com.xps.order.dto.vendor.ApiResponse;

@FeignClient(
        name = "identity-service",
        url = "${services.identity.url}",
        configuration = {AuthenticationRequestInterceptor.class})
public interface IdentityClient {

    @GetMapping("/users/my-info")
    ApiResponse<UserResponse> getMyInfo();

    @GetMapping("/admin/users")
    ApiResponse<IdentityPageResponse<UserResponse>> getAdminUsers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "1") int size);
}
