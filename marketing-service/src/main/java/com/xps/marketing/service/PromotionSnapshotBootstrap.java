package com.xps.marketing.service;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PromotionSnapshotBootstrap {
    PromotionSyncOutboxService promotionSyncOutboxService;

    @EventListener(ApplicationReadyEvent.class)
    public void publishInitialSnapshot() {
        promotionSyncOutboxService.enqueueFullSnapshot();
    }
}
