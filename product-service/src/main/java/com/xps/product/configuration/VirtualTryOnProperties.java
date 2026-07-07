package com.xps.product.configuration;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Component
@ConfigurationProperties(prefix = "app.services.virtual-try-on")
@FieldDefaults(level = AccessLevel.PRIVATE)
public class VirtualTryOnProperties {
    String url;
    int connectTimeoutMs = 600000;
    int readTimeoutMs = 600000;
}
