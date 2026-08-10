package com.xps.payment.configuration;

import org.springframework.boot.context.properties.ConfigurationProperties;

import lombok.Data;

@Data
@ConfigurationProperties(prefix = "payment.vnpay")
public class VnpayProperties {
    private boolean enabled;
    private String tmnCode;
    private String hashSecret;
    private String payUrl;
    private String version = "2.1.0";
    private String command = "pay";
    private String currencyCode = "VND";
    private String locale = "vn";
    private String orderType = "other";
    private Integer timeoutMinutes = 15;
    private String mockSecret;
}
