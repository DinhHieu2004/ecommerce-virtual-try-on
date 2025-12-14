package com.xps.product.service;

import com.xps.product.Entity.ClassificationOption;
import com.xps.product.dto.request.VariantOptionRequest;
import com.xps.product.repository.ClassificationOptionRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.mapstruct.Named;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = lombok.AccessLevel.PRIVATE, makeFinal = true)
public class ClassificationService {

    ClassificationOptionRepository optionRepository;

    @Named("mapOption")
    public ClassificationOption mapOption(VariantOptionRequest request) {


        return optionRepository
                .findByClassificationClassificationNameAndOptionName(
                        request.getClassificationName(),
                        request.getOptionName()
                )
                .orElseThrow(() ->
                        new EntityNotFoundException("Option not found for: " + request.getClassificationName() + " / " + request.getOptionName())
                );
    }
}
