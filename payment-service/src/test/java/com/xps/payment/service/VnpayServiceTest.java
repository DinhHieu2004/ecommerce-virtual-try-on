package com.xps.payment.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.util.UriComponentsBuilder;

import com.xps.payment.configuration.VnpayProperties;
import com.xps.payment.entity.Payment;

class VnpayServiceTest {

    private VnpayService vnpayService;
    private Payment payment;

    @BeforeEach
    void setUp() {
        VnpayProperties properties = new VnpayProperties();
        properties.setEnabled(false);
        properties.setCurrencyCode("VND");
        properties.setMockSecret("test-only-mock-secret");
        vnpayService = new VnpayService(properties);
        payment = Payment.builder()
                .paymentId("payment-1")
                .paymentCode("PAY-001")
                .orderId("order-1")
                .amount(new BigDecimal("125000.00"))
                .build();
    }

    @Test
    void disabledGatewayProducesASignedMockCallbackBoundToPayment() {
        String url = vnpayService.buildPaymentUrl(payment, "127.0.0.1", "http://localhost/callback", null);
        Map<String, String> params = new LinkedHashMap<>(
                UriComponentsBuilder.fromUriString(url).build().getQueryParams().toSingleValueMap());

        assertTrue(vnpayService.verifySignature(params));
        assertTrue(vnpayService.matchesPayment(payment, params));
    }

    @Test
    void callbackIsRejectedWhenSignedFieldsAreModified() {
        String url = vnpayService.buildPaymentUrl(payment, "127.0.0.1", "http://localhost/callback", null);
        Map<String, String> params = new LinkedHashMap<>(
                UriComponentsBuilder.fromUriString(url).build().getQueryParams().toSingleValueMap());
        params.put("vnp_Amount", "1");

        assertFalse(vnpayService.verifySignature(params));
        assertFalse(vnpayService.matchesPayment(payment, params));
    }

    @Test
    void callbackMatchesWhenVnpayOmitsCurrencyCode() {
        String url = vnpayService.buildPaymentUrl(payment, "127.0.0.1", "http://localhost/callback", null);
        Map<String, String> params = new LinkedHashMap<>(
                UriComponentsBuilder.fromUriString(url).build().getQueryParams().toSingleValueMap());
        params.remove("vnp_CurrCode");

        assertTrue(vnpayService.matchesPayment(payment, params));
    }

    @Test
    void callbackSignatureIgnoresApplicationReturnUrlParameters() {
        String url = vnpayService.buildPaymentUrl(payment, "127.0.0.1", "http://localhost/callback", null);
        Map<String, String> params = new LinkedHashMap<>(
                UriComponentsBuilder.fromUriString(url).build().getQueryParams().toSingleValueMap());
        params.put("paymentId", "a-different-routing-value");
        params.put("utm_source", "buyer-app");

        assertTrue(vnpayService.verifySignature(params));
    }

    @Test
    void enabledGatewayProducesVnpaySandboxUrl() {
        VnpayProperties properties = new VnpayProperties();
        properties.setEnabled(true);
        properties.setTmnCode("TESTCODE");
        properties.setHashSecret("test-hash-secret");
        properties.setPayUrl("https://sandbox.vnpayment.vn/paymentv2/vpcpay.html");
        properties.setCurrencyCode("VND");
        properties.setVersion("2.1.0");
        properties.setCommand("pay");
        properties.setLocale("vn");
        properties.setOrderType("other");
        properties.setTimeoutMinutes(15);
        VnpayService enabledService = new VnpayService(properties);

        String url = enabledService.buildPaymentUrl(payment, "127.0.0.1", "http://localhost:5173/orders", null);
        var uri = UriComponentsBuilder.fromUriString(url).build();

        assertEquals("sandbox.vnpayment.vn", uri.getHost());
        assertEquals("TESTCODE", uri.getQueryParams().getFirst("vnp_TmnCode"));
        assertTrue(uri.getQueryParams().getFirst("vnp_TxnRef").matches("[A-Za-z0-9]+"));
        assertFalse(uri.getQueryParams().containsKey("vnp_CancelUrl"));
        assertTrue(uri.getQueryParams().containsKey("vnp_SecureHash"));
    }
}
