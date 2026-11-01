package com.xps.notification.kafka.config;

import java.util.Map;

import org.apache.kafka.clients.consumer.ConsumerConfig;
import org.apache.kafka.common.serialization.StringDeserializer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.ConcurrentKafkaListenerContainerFactory;
import org.springframework.kafka.core.DefaultKafkaConsumerFactory;
import org.springframework.kafka.listener.ContainerProperties;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.kafka.support.serializer.JsonDeserializer;

import com.xps.notification.kafka.dto.OrderLifecycleEvent;

@Configuration
public class OrderLifecycleKafkaConfig {
    @Bean
    ConcurrentKafkaListenerContainerFactory<String, OrderLifecycleEvent> orderLifecycleKafkaListenerContainerFactory(
            @Value("${spring.kafka.bootstrap-servers}") String bootstrapServers,
            DefaultErrorHandler kafkaErrorHandler) {
        Map<String, Object> properties = Map.of(
                ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG,
                bootstrapServers,
                ConsumerConfig.KEY_DESERIALIZER_CLASS_CONFIG,
                StringDeserializer.class,
                ConsumerConfig.VALUE_DESERIALIZER_CLASS_CONFIG,
                JsonDeserializer.class,
                ConsumerConfig.ENABLE_AUTO_COMMIT_CONFIG,
                false,
                ConsumerConfig.AUTO_OFFSET_RESET_CONFIG,
                "earliest",
                JsonDeserializer.TRUSTED_PACKAGES,
                "com.xps.notification.kafka.dto",
                JsonDeserializer.USE_TYPE_INFO_HEADERS,
                false,
                JsonDeserializer.VALUE_DEFAULT_TYPE,
                OrderLifecycleEvent.class.getName());

        var factory = new ConcurrentKafkaListenerContainerFactory<String, OrderLifecycleEvent>();
        factory.setConsumerFactory(new DefaultKafkaConsumerFactory<>(properties));
        factory.setCommonErrorHandler(kafkaErrorHandler);
        factory.getContainerProperties().setAckMode(ContainerProperties.AckMode.RECORD);
        return factory;
    }
}
