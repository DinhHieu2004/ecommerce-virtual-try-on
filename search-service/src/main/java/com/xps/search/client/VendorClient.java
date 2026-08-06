package com.xps.search.client;

import java.util.List;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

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

    public ApiResponse<List<ShopResponse>> getShopsByOwnerIds(List<String> ownerIds) {
        String url = UriComponentsBuilder.fromHttpUrl(vendorBaseUrl + "/shops/by-owner-ids")
                .queryParam("ownerIds", ownerIds == null ? new Object[0] : ownerIds.toArray())
                .toUriString();

        return restTemplate
                .exchange(
                        url, HttpMethod.GET, null, new ParameterizedTypeReference<ApiResponse<List<ShopResponse>>>() {})
                .getBody();
    }
}
