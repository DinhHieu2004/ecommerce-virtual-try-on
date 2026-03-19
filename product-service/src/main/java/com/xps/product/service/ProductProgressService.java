package com.xps.product.service;

import org.springframework.stereotype.Service;

import com.xps.product.entity.Product;
import com.xps.product.entity.ProductProgress;
import com.xps.product.entity.ProductStatus;
import com.xps.product.exception.AppException;
import com.xps.product.exception.ErrorCode;
import com.xps.product.repository.ProductProgressRepository;
import com.xps.product.repository.ProductRepository;

import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = lombok.AccessLevel.PRIVATE, makeFinal = true)
public class ProductProgressService {

    ProductProgressRepository progressRepository;
    ProductRepository productRepository;

    public void initProgress(String productId) {
        if (!progressRepository.existsByProductId(productId)) {
            ProductProgress progress = new ProductProgress(productId);
            progressRepository.save(progress);
        }
    }

    // 2) Mark attributes done
    public void markAttributesDone(String productId) {
        ProductProgress progress = getProgress(productId);
        progress.setAttributesDone(true);
        progressRepository.save(progress);
        checkAndFinalize(productId);
    }

    // 3) Mark images done
    public void markImagesDone(String productId) {
        ProductProgress progress = getProgress(productId);
        progress.setImagesDone(true);
        progressRepository.save(progress);
        checkAndFinalize(productId);
    }

    // 4) Mark variants done
    public void markVariantsDone(String productId) {
        ProductProgress progress = getProgress(productId);
        progress.setVariantsDone(true);
        progressRepository.save(progress);
        checkAndFinalize(productId);
    }

    //   5) Mark shipping done
    public void markShippingDone(String productId) {
        ProductProgress progress = getProgress(productId);
        progress.setShippingDone(true);
        progressRepository.save(progress);
        checkAndFinalize(productId);
    }

    // 6) Get progress
    private ProductProgress getProgress(String productId) {
        return progressRepository
                .findByProductId(productId)
                .orElseThrow(() -> new AppException(ErrorCode.PROGRESS_NOT_FOUND));
    }

    private void checkAndFinalize(String productId) {
        ProductProgress progress = getProgress(productId);

        if (progress.isAttributesDone()
                //   && progress.isImagesDone()
                && progress.isVariantsDone()
        //  && progress.isShippingDone()
        ) {

            // 7.1 Active sản phẩm
            Product product = productRepository.getReferenceById(productId);
            product.setStatus(ProductStatus.unused);
            productRepository.save(product);

            System.out.println("Product " + productId + " đã hoàn thành toàn bộ và ACTIVE!");
        }
    }
}
