package com.xps.identity.service;

import java.time.Duration;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@RequiredArgsConstructor
@Service
public class AuthorizationCacheService {
    private static final Duration TTL = Duration.ofMinutes(15);
    private final StringRedisTemplate redisTemplate;

    public String getScope(String userId) {
        try {
            return redisTemplate.opsForValue().get("authz:user:" + userId);
        } catch (RuntimeException exception) {
            return null;
        }
    }

    public void saveScope(String userId, String scope) {
        try {
            redisTemplate.opsForValue().set("authz:user:" + userId, scope, TTL);
        } catch (RuntimeException exception) {
            log.warn("Cannit cache authorization for {}", userId, exception);
        }
    }

    public void evict(String userId) {
        try {
            redisTemplate.delete("authz:user:" + userId);
        } catch (RuntimeException exception) {
            log.warn("Cannot evict authorization for{}", userId);
        }
    }
}
