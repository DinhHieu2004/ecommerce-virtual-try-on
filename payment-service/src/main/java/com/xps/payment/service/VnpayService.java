package com.xps.payment.service;

import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.StringJoiner;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.stereotype.Service;
import org.springframework.web.util.UriComponentsBuilder;

import com.xps.payment.configuration.VnpayProperties;
import com.xps.payment.entity.Payment;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class VnpayService {

    private static final DateTimeFormatter VNPAY_DATE_TIME_FORMATTER =
            DateTimeFormatter.ofPattern("yyyyMMddHHmmss").withZone(ZoneId.systemDefault());

    private final VnpayProperties properties;

    public String buildPaymentUrl(Payment payment, String ipAddress, String returnUrl, String cancelUrl) {
        if (!isReady()) {
            String fallbackReturnUrl = firstNonBlank(returnUrl, payment.getReturnUrl(), defaultReturnUrl(payment));
            return UriComponentsBuilder.fromUriString(fallbackReturnUrl)
                    .queryParam("paymentId", payment.getPaymentId())
                    .queryParam("vnp_ResponseCode", "00")
                    .queryParam("vnp_TransactionStatus", "00")
                    .queryParam("vnp_TransactionNo", "MOCK-" + payment.getPaymentCode())
                    .queryParam(
                            "vnp_Amount",
                            payment.getAmount()
                                    .multiply(BigDecimal.valueOf(100))
                                    .toPlainString())
                    .build()
                    .toUriString();
        }

        Map<String, String> params = new LinkedHashMap<>();
        params.put("vnp_Version", properties.getVersion());
        params.put("vnp_Command", properties.getCommand());
        params.put("vnp_TmnCode", properties.getTmnCode());
        params.put(
                "vnp_Amount",
                payment.getAmount().multiply(BigDecimal.valueOf(100)).toPlainString());
        params.put("vnp_CurrCode", properties.getCurrencyCode());
        params.put("vnp_TxnRef", payment.getPaymentCode());
        params.put("vnp_OrderInfo", buildOrderInfo(payment));
        params.put("vnp_OrderType", properties.getOrderType());
        params.put("vnp_Locale", properties.getLocale());
        params.put(
                "vnp_ReturnUrl",
                appendPaymentId(firstNonBlank(returnUrl, payment.getReturnUrl(), defaultReturnUrl(payment)), payment));
        params.put("vnp_IpAddr", firstNonBlank(ipAddress, "127.0.0.1", "127.0.0.1"));
        params.put("vnp_CreateDate", VNPAY_DATE_TIME_FORMATTER.format(Instant.now()));
        params.put(
                "vnp_ExpireDate",
                VNPAY_DATE_TIME_FORMATTER.format(Instant.now().plusSeconds(properties.getTimeoutMinutes() * 60L)));
        params.put(
                "vnp_CancelUrl",
                appendPaymentId(firstNonBlank(cancelUrl, payment.getCancelUrl(), defaultReturnUrl(payment)), payment));

        String query = buildQueryString(params);
        String secureHash = hmacSHA512(properties.getHashSecret(), query);

        return UriComponentsBuilder.fromHttpUrl(properties.getPayUrl())
                .query(query)
                .queryParam("vnp_SecureHash", secureHash)
                .build(false)
                .toUriString();
    }

    public boolean verifySignature(Map<String, String> params) {
        if (!isReady()) {
            return true;
        }

        String providedHash = params.get("vnp_SecureHash");
        if (providedHash == null || providedHash.isBlank()) {
            return false;
        }

        Map<String, String> filtered = new LinkedHashMap<>();
        for (Map.Entry<String, String> entry : params.entrySet()) {
            String key = entry.getKey();
            if (key == null) {
                continue;
            }
            if ("vnp_SecureHash".equalsIgnoreCase(key) || "vnp_SecureHashType".equalsIgnoreCase(key)) {
                continue;
            }
            if (entry.getValue() != null) {
                filtered.put(key, entry.getValue());
            }
        }

        String calculatedHash = hmacSHA512(properties.getHashSecret(), buildQueryString(filtered));
        return calculatedHash.equalsIgnoreCase(providedHash);
    }

    private boolean isReady() {
        return properties.isEnabled()
                && properties.getTmnCode() != null
                && !properties.getTmnCode().isBlank()
                && properties.getHashSecret() != null
                && !properties.getHashSecret().isBlank();
    }

    private String buildOrderInfo(Payment payment) {
        return new StringJoiner(" ")
                .add("Payment")
                .add(payment.getPaymentCode())
                .add("for")
                .add(payment.getOrderId())
                .toString();
    }

    private String buildQueryString(Map<String, String> params) {
        List<Map.Entry<String, String>> entries = new ArrayList<>(params.entrySet());
        entries.sort(Map.Entry.comparingByKey());

        StringBuilder builder = new StringBuilder();
        for (Map.Entry<String, String> entry : entries) {
            if (entry.getValue() == null || entry.getValue().isBlank()) {
                continue;
            }
            if (!builder.isEmpty()) {
                builder.append('&');
            }
            builder.append(encode(entry.getKey())).append('=').append(encode(entry.getValue()));
        }
        return builder.toString();
    }

    private String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20");
    }

    private String hmacSHA512(String secretKey, String data) {
        try {
            Mac hmac512 = Mac.getInstance("HmacSHA512");
            SecretKeySpec secretKeySpec = new SecretKeySpec(secretKey.getBytes(StandardCharsets.UTF_8), "HmacSHA512");
            hmac512.init(secretKeySpec);
            byte[] bytes = hmac512.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hash = new StringBuilder();
            for (byte b : bytes) {
                String hex = Integer.toHexString(b & 0xff).toUpperCase();
                if (hex.length() == 1) {
                    hash.append('0');
                }
                hash.append(hex);
            }
            return hash.toString();
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to sign VNPAY request", exception);
        }
    }

    private String firstNonBlank(String first, String second, String third) {
        if (first != null && !first.isBlank()) {
            return first;
        }
        if (second != null && !second.isBlank()) {
            return second;
        }
        return third;
    }

    private String defaultReturnUrl(Payment payment) {
        return "/payment/payments/vnpay/return/" + payment.getPaymentId();
    }

    private String appendPaymentId(String url, Payment payment) {
        if (url == null || url.isBlank()) {
            return defaultReturnUrl(payment);
        }

        return UriComponentsBuilder.fromUriString(url)
                .queryParamIfPresent("paymentId", java.util.Optional.ofNullable(payment.getPaymentId()))
                .build(true)
                .toUriString();
    }
}
