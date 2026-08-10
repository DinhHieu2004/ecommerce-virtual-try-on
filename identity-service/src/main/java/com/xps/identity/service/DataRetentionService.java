package com.xps.identity.service;

import java.time.Duration;
import java.time.Instant;
import java.util.Date;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.identity.repository.InvalidatedTokenRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class DataRetentionService {

    private final InvalidatedTokenRepository invalidatedTokenRepository;

    @Scheduled(cron = "${app.retention.cleanup-cron:0 20 3 * * *}")
    @Transactional
    public void deleteExpiredInvalidatedTokens() {
        Date cutoff = Date.from(Instant.now().minus(Duration.ofDays(1)));
        long deleted = invalidatedTokenRepository.deleteByExpiryTimeBefore(cutoff);
        if (deleted > 0) {
            log.info("Deleted {} expired invalidated tokens", deleted);
        }
    }
}
