package com.xps.product.service;

import java.util.List;
import java.util.stream.Collectors;

import jakarta.transaction.Transactional;

import org.springframework.stereotype.Service;

import com.xps.product.dto.request.ProductClassificationRequest;
import com.xps.product.entity.ClassificationOption;
import com.xps.product.entity.Product;
import com.xps.product.entity.ProductClassification;
import com.xps.product.exception.AppException;
import com.xps.product.exception.ErrorCode;
import com.xps.product.mapper.ClassificationMapper;
import com.xps.product.mapper.ClassificationOptionMapper;
import com.xps.product.repository.ProductClassificationRepository;
import com.xps.product.repository.ProductRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductClassificationService {

    ProductClassificationRepository classificationRepository;
    ClassificationMapper classificationMapper;
    ClassificationOptionMapper optionMapper;
    ProductRepository productRepository;

    @Transactional
    public List<ProductClassification> createClassifications(
            String productId, List<ProductClassificationRequest> requests) {

        Product product =
                productRepository.findById(productId).orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));
        List<ProductClassification> classificationEntities = requests.stream()
                .map(request -> {
                    ProductClassification classification = classificationMapper.toProductClassification(request);
                    classification.setProduct(product);

                    List<ClassificationOption> optionEntities =
                            optionMapper.toClassificationOptionList(request.getOptions());

                    optionEntities.forEach(option -> option.setClassification(classification));

                    classification.setOptions(optionEntities);

                    return classification;
                })
                .collect(Collectors.toList());

        return classificationRepository.saveAll(classificationEntities);
    }
}
