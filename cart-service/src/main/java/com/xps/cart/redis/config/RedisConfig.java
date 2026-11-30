package com.xps.cart.redis.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.serializer.Jackson2JsonRedisSerializer;
import org.springframework.data.redis.serializer.StringRedisSerializer;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.cart.dto.response.CartResponse;

@Configuration
public class RedisConfig {

    @Bean
    public RedisTemplate<String, CartResponse> cartRedisTemplate(RedisConnectionFactory connectionFactory) {
        RedisTemplate<String, CartResponse> template = new RedisTemplate<>();
        template.setConnectionFactory(connectionFactory);

        // key
        StringRedisSerializer stringSerializer = new StringRedisSerializer();
        template.setKeySerializer(stringSerializer);
        template.setHashKeySerializer(stringSerializer);

        Jackson2JsonRedisSerializer<CartResponse> valueSerializer =
                new Jackson2JsonRedisSerializer<>(CartResponse.class);
        valueSerializer.setObjectMapper(new ObjectMapper().findAndRegisterModules());
        template.setValueSerializer(valueSerializer);
        template.setHashValueSerializer(valueSerializer);
        template.afterPropertiesSet();

        return template;
    }
}
