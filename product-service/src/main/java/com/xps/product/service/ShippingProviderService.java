package com.xps.product.service;

import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Service;

import com.xps.product.dto.response.ShippingProviderResponse;
import com.xps.product.entity.ShippingProvider;
import com.xps.product.repository.ShippingProviderRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ShippingProviderService {

    ShippingProviderRepository shippingProviderRepository;

    public List<ShippingProviderResponse> getAllProviders() {
        return shippingProviderRepository.findAll().stream()
                .sorted(Comparator.comparing(
                        provider -> provider.getProviderName() == null ? "" : provider.getProviderName(),
                        String.CASE_INSENSITIVE_ORDER))
                .map(this::toResponse)
                .toList();
    }

    private ShippingProviderResponse toResponse(ShippingProvider provider) {
        return ShippingProviderResponse.builder()
                .providerId(provider.getProviderId())
                .providerName(provider.getProviderName())
                .serviceType(
                        provider.getServiceType() == null
                                ? null
                                : com.xps.product.dto.response.ServiceType.valueOf(
                                        provider.getServiceType().name()))
                .isEnabled(Boolean.TRUE)
                .build();
    }
}
