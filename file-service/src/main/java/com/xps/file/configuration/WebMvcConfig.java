package com.xps.file.configuration;

import org.springframework.context.annotation.Configuration;

@Configuration
public class WebMvcConfig {
    // CORS is centralized at the API gateway to avoid duplicate Access-Control-Allow-Origin headers.
}

