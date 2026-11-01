package com.xps.identity.service;

import java.time.Duration;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class TokenCacheService {
    private static final String PREFIX = "auth:token:";
    private static final Duration VALID_CACHE_TTL = Duration.ofSeconds(30);

    private final StringRedisTemplate redisTemplate;

    public String getState(String jti) {
        try {
            return redisTemplate.opsForValue().get(PREFIX + jti);
        } catch (RuntimeException exception) {
            log.warn("Cannot read token state from Redis", exception);
            return null;
        }
    }

    public void cacheValid(String jti) {
        try {
            redisTemplate.opsForValue().set(PREFIX + jti, "VALID", VALID_CACHE_TTL);
        } catch (RuntimeException exception) {
            log.warn("Cannot value valid token", exception);
        }
    }

    public void cacheRevoked(String jti, Duration ttl) {
        if (ttl.isNegative() || ttl.isZero()) {
            return;
        }
        try {
            redisTemplate.opsForValue().set(PREFIX + jti, "REVOKED", ttl);
        } catch (RuntimeException exception) {
            log.warn("Cannit cache revoked token", exception);
        }
    }
}
