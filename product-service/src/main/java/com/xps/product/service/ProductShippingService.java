package com.xps.product.service;

import com.xps.product.Entity.Product;
import com.xps.product.Entity.ProductShipping;
import com.xps.product.dto.request.ProductShippingRequest;
import com.xps.product.dto.response.ProductShippingResponse;
import com.xps.product.mapper.ProductShippingMapper;
import com.xps.product.repository.ProductRepository;
import com.xps.product.repository.ProductShippingRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;


@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductShippingService {

    ProductShippingRepository shippingRepository;
    ProductShippingMapper shippingMapper;
    ProductRepository productRepository;

    @Transactional
    public ProductShippingResponse createShipping(
            String productId,
            ProductShippingRequest request
    ) {

        Product productRef = productRepository.getReferenceById(productId);

        ProductShipping shipping = shippingRepository
                .findByProduct_ProductId(productId)
                .orElseGet(ProductShipping::new);

        shipping.setProduct(productRef);
        shipping.setPackageWeight(request.getPackageWeight());
        shipping.setPackageHeight(request.getPackageHeight());
        shipping.setPackageWidth(request.getPackageWidth());
        shipping.setPackageLength(request.getPackageLength());

        ProductShipping saved = shippingRepository.save(shipping);
        return shippingMapper.toProductShippingResponse(saved);
    }
}
