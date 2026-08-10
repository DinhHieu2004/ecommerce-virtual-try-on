package com.xps.order.services;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.xps.order.exception.AppException;
import com.xps.order.exception.ErrorCode;

@Service
public class InternalApiKeyService {
    private final String expectedKey;

    public InternalApiKeyService(@Value("${app.internal-api-key}") String expectedKey) {
        this.expectedKey = expectedKey;
    }

    public void requireValid(String suppliedKey) {
        if (!StringUtils.hasText(expectedKey)
                || !StringUtils.hasText(suppliedKey)
                || !MessageDigest.isEqual(
                        expectedKey.getBytes(StandardCharsets.UTF_8), suppliedKey.getBytes(StandardCharsets.UTF_8))) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }
    }
}
