package com.xps.payment.controller;

import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.xps.payment.dto.ApiResponse;
import com.xps.payment.dto.request.CreatePaymentRequest;
import com.xps.payment.dto.request.RefundPaymentRequest;
import com.xps.payment.dto.response.PaymentCheckoutResponse;
import com.xps.payment.dto.response.PaymentResponse;
import com.xps.payment.service.PaymentService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping
    public ApiResponse<PaymentCheckoutResponse> createPayment(@Valid @RequestBody CreatePaymentRequest request) {
        return ApiResponse.<PaymentCheckoutResponse>builder()
                .result(paymentService.createPayment(request))
                .build();
    }

    @GetMapping("/{paymentId}")
    public ApiResponse<PaymentResponse> getPayment(@PathVariable String paymentId) {
        return ApiResponse.<PaymentResponse>builder()
                .result(paymentService.getPayment(paymentId))
                .build();
    }

    @GetMapping("/order/{orderId}")
    public ApiResponse<List<PaymentResponse>> getPaymentsByOrderId(@PathVariable String orderId) {
        return ApiResponse.<List<PaymentResponse>>builder()
                .result(paymentService.getPaymentsByOrderId(orderId))
                .build();
    }

    @RequestMapping(
            value = "/vnpay/return/{paymentId}",
            method = {RequestMethod.GET, RequestMethod.POST})
    public ApiResponse<PaymentResponse> handleVnpayReturn(
            @PathVariable String paymentId, @RequestParam Map<String, String> params) {
        return ApiResponse.<PaymentResponse>builder()
                .result(paymentService.handleVnpayCallback(paymentId, params))
                .build();
    }

    @RequestMapping(
            value = "/vnpay/ipn/{paymentId}",
            method = {RequestMethod.GET, RequestMethod.POST})
    public ApiResponse<PaymentResponse> handleVnpayIpn(
            @PathVariable String paymentId, @RequestParam Map<String, String> params) {
        return ApiResponse.<PaymentResponse>builder()
                .result(paymentService.handleVnpayCallback(paymentId, params))
                .build();
    }

    @PostMapping("/{paymentId}/cod/collect")
    public ApiResponse<PaymentResponse> collectCodPayment(@PathVariable String paymentId) {
        return ApiResponse.<PaymentResponse>builder()
                .result(paymentService.collectCodPayment(paymentId))
                .build();
    }

    @PostMapping("/{paymentId}/refund/request")
    public ApiResponse<PaymentResponse> requestRefund(
            @PathVariable String paymentId, @RequestBody Map<String, String> body) {
        return ApiResponse.<PaymentResponse>builder()
                .result(paymentService.requestRefund(paymentId, body.get("reason")))
                .build();
    }

    @PostMapping("/{paymentId}/refund/complete")
    public ApiResponse<PaymentResponse> completeRefund(
            @PathVariable String paymentId, @Valid @RequestBody RefundPaymentRequest request) {
        return ApiResponse.<PaymentResponse>builder()
                .result(paymentService.completeRefund(paymentId, request))
                .build();
    }

    @GetMapping("/health")
    public ApiResponse<String> health() {
        return ApiResponse.<String>builder().result("payment-service-ok").build();
    }
}
