package com.xps.product.service;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.product.dto.response.ShippingProviderResponse;
import com.xps.product.entity.Product;
import com.xps.product.entity.ShippingProvider;
import com.xps.product.repository.ProductRepository;
import com.xps.product.repository.ProductShippingServiceRepository;
import com.xps.product.repository.ShippingProviderRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductShippingProviderService {

    ProductShippingServiceRepository productShippingServiceRepository;
    ShippingProviderRepository shippingProviderRepository;
    ProductRepository productRepository;

    @Transactional
    public List<ShippingProviderResponse> syncShippingProviders(String productId, List<String> providerIds) {
        productShippingServiceRepository.deleteByProduct_ProductId(productId);

        List<String> normalizedIds = providerIds == null
                ? List.of()
                : providerIds.stream()
                        .filter(id -> id != null && !id.isBlank())
                        .distinct()
                        .toList();
        if (normalizedIds.isEmpty()) {
            return List.of();
        }

        Product productRef = productRepository.getReferenceById(productId);
        List<ShippingProvider> providers = new ArrayList<>();
        shippingProviderRepository.findAllById(normalizedIds).forEach(providers::add);
        Set<String> providerIdSet = new LinkedHashSet<>();
        for (ShippingProvider provider : providers) {
            providerIdSet.add(provider.getProviderId());
        }

        List<com.xps.product.entity.ProductShippingService> links = new ArrayList<>();
        for (String providerId : normalizedIds) {
            if (!providerIdSet.contains(providerId)) {
                continue;
            }
            ShippingProvider providerRef = shippingProviderRepository.getReferenceById(providerId);
            links.add(com.xps.product.entity.ProductShippingService.builder()
                    .product(productRef)
                    .provider(providerRef)
                    .isEnabled(true)
                    .build());
        }

        return productShippingServiceRepository.saveAll(links).stream()
                .map(link -> ShippingProviderResponse.builder()
                        .providerId(link.getProvider().getProviderId())
                        .providerName(link.getProvider().getProviderName())
                        .serviceType(
                                link.getProvider().getServiceType() == null
                                        ? null
                                        : com.xps.product.dto.response.ServiceType.valueOf(link.getProvider()
                                                .getServiceType()
                                                .name()))
                        .isEnabled(link.getIsEnabled())
                        .build())
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ShippingProviderResponse> getShippingProviders(String productId) {
        return productShippingServiceRepository.findByProduct_ProductId(productId).stream()
                .map(link -> ShippingProviderResponse.builder()
                        .providerId(link.getProvider().getProviderId())
                        .providerName(link.getProvider().getProviderName())
                        .serviceType(
                                link.getProvider().getServiceType() == null
                                        ? null
                                        : com.xps.product.dto.response.ServiceType.valueOf(link.getProvider()
                                                .getServiceType()
                                                .name()))
                        .isEnabled(link.getIsEnabled())
                        .build())
                .toList();
    }
}
