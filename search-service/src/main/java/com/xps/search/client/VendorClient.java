package com.xps.search.client;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import com.xps.search.dto.ApiResponse;
import com.xps.search.dto.vendor.ShopResponse;

@Component
public class VendorClient {
    private final RestTemplate restTemplate;
    private final String vendorBaseUrl;

    public VendorClient(org.springframework.core.env.Environment environment) {
        this.restTemplate = new RestTemplate();
        this.vendorBaseUrl = environment.getProperty("app.services.vendor.url", "http://localhost:8086/vendor");
    }

    public ApiResponse<ShopResponse> getShopById(String shopId) {
        return restTemplate
                .exchange(
                        vendorBaseUrl + "/shops/{shopId}",
                        HttpMethod.GET,
                        null,
                        new ParameterizedTypeReference<ApiResponse<ShopResponse>>() {},
                        shopId)
                .getBody();
    }
}
