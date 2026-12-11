package com.xps.profile.kafka.producer;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.profile.kafka.dto.UserProfileCreationResult;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class ProfileCreationResultProducer {
    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    @Value("${app.kafka.topic.profile-creation-result}")
    private String topic;

    public void send(UserProfileCreationResult result) throws JsonProcessingException {
        kafkaTemplate.send(topic, result.userId(), objectMapper.writeValueAsString(result));
    }
}
