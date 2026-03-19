package com.xps.product.service;

import jakarta.persistence.EntityNotFoundException;

import org.mapstruct.Named;
import org.springframework.stereotype.Service;

import com.xps.product.dto.request.VariantOptionRequest;
import com.xps.product.entity.ClassificationOption;
import com.xps.product.repository.ClassificationOptionRepository;

import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = lombok.AccessLevel.PRIVATE, makeFinal = true)
public class ClassificationService {

    ClassificationOptionRepository optionRepository;

    @Named("mapOption")
    public ClassificationOption mapOption(VariantOptionRequest request) {
        if (request == null) throw new EntityNotFoundException("Option request is null");

        String productId = request.getProductId();
        String classificationName = request.getClassificationName();
        String optionName = request.getOptionName();

        return optionRepository
                .findByClassificationProductProductIdAndClassificationClassificationNameAndOptionName(
                        productId, classificationName, optionName)
                .orElseThrow(() -> new EntityNotFoundException("Option not found for: productId=" + productId + ", "
                        + classificationName + " / " + optionName));
    }
}
