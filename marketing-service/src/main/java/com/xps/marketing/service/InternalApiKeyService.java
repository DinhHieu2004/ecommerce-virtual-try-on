package com.xps.marketing.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.xps.marketing.exception.AppException;
import com.xps.marketing.exception.ErrorCode;

@Service
public class InternalApiKeyService {

    private final byte[] expectedKey;

    public InternalApiKeyService(@Value("${app.internal-api-key}") String expectedKey) {
        if (!StringUtils.hasText(expectedKey)) {
            throw new IllegalStateException("app.internal-api-key must be configured");
        }
        this.expectedKey = expectedKey.getBytes(StandardCharsets.UTF_8);
    }

    public void requireValid(String suppliedKey) {
        byte[] supplied = suppliedKey == null ? new byte[0] : suppliedKey.getBytes(StandardCharsets.UTF_8);
        if (!MessageDigest.isEqual(expectedKey, supplied)) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }
    }
}
