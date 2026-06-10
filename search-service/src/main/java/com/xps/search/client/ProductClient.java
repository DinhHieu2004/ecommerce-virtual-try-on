package com.xps.search.client;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import com.xps.search.dto.productapi.ApiResponse;
import com.xps.search.dto.productapi.PageResponse;
import com.xps.search.dto.productapi.ProductDisplayResponse;
import com.xps.search.dto.productapi.ProductResponse;

@Component
public class ProductClient {
    private final RestTemplate restTemplate;
    private final String productBaseUrl;

    public ProductClient(org.springframework.core.env.Environment environment) {
        this.restTemplate = new RestTemplate();
        this.productBaseUrl = environment.getProperty("app.services.product.url", "http://localhost:8089/product");
    }

    public ApiResponse<PageResponse<ProductDisplayResponse>> getProducts(int page, int size) {
        return restTemplate
                .exchange(
                        productBaseUrl + "/products?page={page}&size={size}",
                        HttpMethod.GET,
                        null,
                        new ParameterizedTypeReference<ApiResponse<PageResponse<ProductDisplayResponse>>>() {},
                        page,
                        size)
                .getBody();
    }

    public ApiResponse<ProductResponse> getProductById(String productId) {
        return restTemplate
                .exchange(
                        productBaseUrl + "/products/{productId}",
                        HttpMethod.GET,
                        null,
                        new ParameterizedTypeReference<ApiResponse<ProductResponse>>() {},
                        productId)
                .getBody();
    }
}
