package com.xps.profile.kafka.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

@Configuration
public class KafkaConfig {

    @Bean
    public NewTopic userFollowedTopic() {
        return TopicBuilder.name("user-followed").partitions(3).replicas(1).build();
    }

    @Bean
    public NewTopic userProfileCreationRequestedTopic() {
        return TopicBuilder.name("user-profile-creation-requested")
                .partitions(3)
                .replicas(1)
                .build();
    }

    @Bean
    public NewTopic userProfileCreationResultTopic() {
        return TopicBuilder.name("user-profile-creation-result")
                .partitions(3)
                .replicas(1)
                .build();
    }

    @Bean
    public NewTopic userProfileDeletionRequestedTopic() {
        return TopicBuilder.name("user-profile-deletion-requested")
                .partitions(3)
                .replicas(1)
                .build();
    }
}
