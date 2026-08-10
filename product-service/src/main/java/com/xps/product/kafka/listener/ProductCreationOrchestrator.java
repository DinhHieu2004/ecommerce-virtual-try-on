package com.xps.product.kafka.listener;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.xps.product.dto.request.ProductRequest;
import com.xps.product.kafka.producer.ProductImageTaskProducer;
import com.xps.product.kafka.producer.ProductShippingTaskProducer;
import com.xps.product.kafka.producer.ProductVariantTaskProducer;
import com.xps.product.kafka.task.ImageTask;
import com.xps.product.kafka.task.ProductCreationTask;
import com.xps.product.kafka.task.ShippingTask;
import com.xps.product.kafka.task.VariantTask;
import com.xps.product.service.ProductAttributeService;
import com.xps.product.service.ProductClassificationService;
import com.xps.product.service.ProductCreationTaskExecutionService;
import com.xps.product.service.ProductProgressService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductCreationOrchestrator {

    ProductImageTaskProducer productImageTaskProducer;
    ProductShippingTaskProducer productShippingTaskProducer;
    ProductVariantTaskProducer productVariantTaskProducer;
    ProductAttributeService attributeService;
    ProductClassificationService productClassificationService;
    ProductProgressService progressService;
    ProductCreationTaskExecutionService taskExecutionService;

    @KafkaListener(topics = "${app.kafka.topic.product-creation-start}", groupId = "${spring.kafka.consumer.group-id}")
    public void handleProductCreationTask(ProductCreationTask task) {

        taskExecutionService.execute(task.getProductId(), "ORCHESTRATE", () -> orchestrate(task));
    }

    private void orchestrate(ProductCreationTask task) {

        String productId = task.getProductId();
        ProductRequest request = task.getRequest();

        // -----------------------------------------------------------------
        // PHASE 1: Các Task Độc lập (Chỉ cần Product ID đã tồn tại)
        // -----------------------------------------------------------------

        // 1. Task Images (Chèn hình ảnh)
        // Lỗi FK trước đây sẽ được khắc phục vì Product ID đã tồn tại
        productImageTaskProducer.publishImageTask(new ImageTask(productId, task.getProductImagesUrls()));

        // 2. Task Shipping (Chèn thông tin vận chuyển)
        // Khắc phục lỗi NullPointerException nếu request.getShipping() là null
        if (request.getShipping() != null) {
            productShippingTaskProducer.publishShippingTask(new ShippingTask(productId, request.getShipping()));
        } else {
            progressService.markShippingDone(productId);
        }

        // -----------------------------------------------------------------
        // PHASE 2: Task Phân loại/Thuộc tính (Phải chạy TRƯỚC Task Variants)
        // Task này sẽ tạo ra Classification và Options trong DB
        // -----------------------------------------------------------------

        // 3. Task Attributes và Classifications (Có thể xử lý ngay trong Listener này)
        // Vì chúng ta cần đảm bảo transaction của Classification commit xong trước khi Variants chạy

        // A. Tạo Attributes
        attributeService.createAttributes(productId, request.getAttributes());

        // B. Tạo Classifications & Options
        // Lỗi "Option not found" sẽ được khắc phục sau khi phương thức này chạy thành công
        productClassificationService.createClassifications(productId, request.getClassifications());
        progressService.markAttributesDone(productId);

        // -----------------------------------------------------------------
        // PHASE 3: Task Phụ thuộc (Chỉ chạy sau khi Phase 2 thành công)
        // -----------------------------------------------------------------

        // 4. Task Variants
        productVariantTaskProducer.publishVariantTask(
                new VariantTask(productId, request.getVariants(), task.getVariantImagesUrls()));

        // Lưu ý: Nếu bạn muốn Phase 2 và Phase 3 chắc chắn chạy trên các transaction khác nhau (để đảm bảo commit),
        // bạn có thể bắn thêm một Event trung gian sau Phase 2 để trigger Phase 3.
    }
}
