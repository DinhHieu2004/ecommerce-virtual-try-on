package com.xps.profile.kafka.producer;

import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.xps.profile.kafka.dto.FollowEvent;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class FollowProducer {
    KafkaTemplate<String, Object> kafkaTemplate;

    public void sendFollowEvent(FollowEvent event) {
        log.info("Sending follow event: {}", event);
        kafkaTemplate.send("user-followed", event.getFollowerId(), event);
    }
}
