package com.xps.order.clients;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.xps.order.configuration.AuthenticationRequestInterceptor;
import com.xps.order.dto.ApiResponse;
import com.xps.order.dto.payment.CreatePaymentRequest;
import com.xps.order.dto.payment.PaymentCheckoutResponse;
import com.xps.order.dto.payment.PaymentResponse;

@FeignClient(
        name = "payment-service",
        url = "${services.payment.url}",
        configuration = {AuthenticationRequestInterceptor.class})
public interface PaymentClient {

    @PostMapping("/payments")
    ApiResponse<PaymentCheckoutResponse> createPayment(@RequestBody CreatePaymentRequest request);

    @PostMapping("/payments/{paymentId}/cod/collect")
    ApiResponse<PaymentResponse> collectCodPayment(@PathVariable("paymentId") String paymentId);

    @PostMapping("/payments/order/{orderId}/cancel")
    ApiResponse<Object> cancelOrderPayment(@PathVariable("orderId") String orderId);
}
