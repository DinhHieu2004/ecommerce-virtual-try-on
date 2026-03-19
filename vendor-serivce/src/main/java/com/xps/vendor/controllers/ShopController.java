package com.xps.vendor.controllers;

import com.xps.vendor.dto.ApiResponse;
import com.xps.vendor.dto.requests.ShopRequest;
import com.xps.vendor.dto.responses.ShopResponse;
import com.xps.vendor.services.ShopService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ShopController {
    ShopService shopService;

    @PostMapping("/create")
    ApiResponse<ShopResponse> createShop(@RequestBody ShopRequest request){
        return ApiResponse.<ShopResponse>builder()
                .result(shopService.createShop(request))
                .build();
    }
}
