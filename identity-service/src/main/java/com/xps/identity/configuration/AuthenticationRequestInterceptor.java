package com.xps.identity.configuration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.util.StringUtils;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import feign.RequestInterceptor;
import feign.RequestTemplate;

public class AuthenticationRequestInterceptor implements RequestInterceptor {
    @Value("${app.internal-api-key}")
    private String internalApiKey;

    @Override
    public void apply(RequestTemplate template) {
        if (StringUtils.hasText(internalApiKey)) {
            template.header("X-Internal-Api-Key", internalApiKey);
        }
        ServletRequestAttributes servletRequestAttributes =
                (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();

        if (servletRequestAttributes == null || servletRequestAttributes.getRequest() == null) {
            return;
        }

        var authHeader = servletRequestAttributes.getRequest().getHeader("Authorization");

        if (StringUtils.hasText(authHeader)) template.header("Authorization", authHeader);
    }
}
