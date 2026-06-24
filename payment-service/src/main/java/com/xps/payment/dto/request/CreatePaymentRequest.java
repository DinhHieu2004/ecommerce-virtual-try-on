package com.xps.payment.dto.request;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import com.xps.payment.entity.PaymentMethod;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class CreatePaymentRequest {
    @NotBlank
    String orderId;

    String userId;

    @NotNull
    PaymentMethod paymentMethod;

    @NotNull
    @DecimalMin("0.01")
    BigDecimal amount;

    String description;
    String returnUrl;
    String cancelUrl;
    String ipAddress;
}
