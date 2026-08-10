package com.xps.payment.service;

import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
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
            Map<String, String> mockParams = new LinkedHashMap<>();
            mockParams.put("paymentId", payment.getPaymentId());
            mockParams.put("vnp_ResponseCode", "00");
            mockParams.put("vnp_TransactionStatus", "00");
            mockParams.put("vnp_TransactionNo", "MOCK-" + payment.getPaymentCode());
            mockParams.put("vnp_Amount", toGatewayAmount(payment.getAmount()));
            mockParams.put("vnp_CurrCode", properties.getCurrencyCode());
            mockParams.put("vnp_TxnRef", gatewayTxnRef(payment));
            mockParams.put("vnp_Mock", "true");
            mockParams.put(
                    "vnp_SecureHash",
                    hmacSHA512(properties.getMockSecret(), buildQueryString(signableVnpParams(mockParams))));
            return UriComponentsBuilder.fromUriString(fallbackReturnUrl)
                    .queryParams(new org.springframework.util.LinkedMultiValueMap<>(mockParams.entrySet().stream()
                            .collect(java.util.stream.Collectors.toMap(
                                    Map.Entry::getKey,
                                    entry -> List.of(entry.getValue()),
                                    (left, right) -> left,
                                    LinkedHashMap::new))))
                    .build()
                    .toUriString();
        }

        Map<String, String> params = new LinkedHashMap<>();
        params.put("vnp_Version", properties.getVersion());
        params.put("vnp_Command", properties.getCommand());
        params.put("vnp_TmnCode", properties.getTmnCode());
        params.put("vnp_Amount", toGatewayAmount(payment.getAmount()));
        params.put("vnp_CurrCode", properties.getCurrencyCode());
        params.put("vnp_TxnRef", gatewayTxnRef(payment));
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
            return "true".equals(params.get("vnp_Mock")) && verifyHash(params, properties.getMockSecret());
        }

        return verifyHash(params, properties.getHashSecret());
    }

    public boolean matchesPayment(Payment payment, Map<String, String> params) {
        if (payment == null || params == null) {
            return false;
        }
        String callbackCurrency = params.get("vnp_CurrCode");
        String callbackTmnCode = params.get("vnp_TmnCode");
        return gatewayTxnRef(payment).equals(params.get("vnp_TxnRef"))
                && toGatewayAmount(payment.getAmount()).equals(params.get("vnp_Amount"))
                && (!org.springframework.util.StringUtils.hasText(callbackCurrency)
                        || properties.getCurrencyCode().equalsIgnoreCase(callbackCurrency))
                && (!org.springframework.util.StringUtils.hasText(properties.getTmnCode())
                        || properties.getTmnCode().equals(callbackTmnCode));
    }

    private boolean verifyHash(Map<String, String> params, String secret) {
        if (params == null || !org.springframework.util.StringUtils.hasText(secret)) {
            return false;
        }

        String providedHash = params.get("vnp_SecureHash");
        if (providedHash == null || providedHash.isBlank()) {
            return false;
        }

        String calculatedHash = hmacSHA512(secret, buildQueryString(signableVnpParams(params)));
        return MessageDigest.isEqual(
                calculatedHash.toUpperCase(java.util.Locale.ROOT).getBytes(StandardCharsets.US_ASCII),
                providedHash.toUpperCase(java.util.Locale.ROOT).getBytes(StandardCharsets.US_ASCII));
    }

    private Map<String, String> signableVnpParams(Map<String, String> params) {
        Map<String, String> filtered = new LinkedHashMap<>();
        for (Map.Entry<String, String> entry : params.entrySet()) {
            String key = entry.getKey();
            if (key == null || !key.regionMatches(true, 0, "vnp_", 0, 4)) {
                continue;
            }
            if ("vnp_SecureHash".equalsIgnoreCase(key) || "vnp_SecureHashType".equalsIgnoreCase(key)) {
                continue;
            }
            if (entry.getValue() != null) {
                filtered.put(key, entry.getValue());
            }
        }
        return filtered;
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
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private String gatewayTxnRef(Payment payment) {
        return payment.getPaymentCode().replaceAll("[^A-Za-z0-9]", "");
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

    private String toGatewayAmount(BigDecimal amount) {
        try {
            return amount.multiply(BigDecimal.valueOf(100)).toBigIntegerExact().toString();
        } catch (ArithmeticException exception) {
            throw new IllegalArgumentException("VNPAY amount has more than two decimal places", exception);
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
