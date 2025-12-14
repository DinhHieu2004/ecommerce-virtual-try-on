package com.xps.product.event.listener;

import com.xps.product.service.ProductClassificationService;
import lombok.AccessLevel;
import lombok.experimental.FieldDefaults;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.core.KafkaTemplate;
import com.xps.product.dto.request.ProductRequest;
import com.xps.product.event.task.ImageTask;
import com.xps.product.event.task.ProductCreationTask;
import com.xps.product.event.task.ShippingTask;
import com.xps.product.service.ClassificationService;
import com.xps.product.service.ProductAttributeService;
import com.xps.product.event.task.VariantTask;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductCreationOrchestrator {

    KafkaTemplate<String, Object> kafkaTemplate;

    ProductAttributeService attributeService;
    ProductClassificationService productClassificationService;

    @KafkaListener(topics = "product-creation-start-topic", groupId = "product-service-group")
    public void handleProductCreationTask(ProductCreationTask task) {

        String productId = task.getProductId();
        ProductRequest request = task.getRequest();

        // -----------------------------------------------------------------
        // PHASE 1: Các Task Độc lập (Chỉ cần Product ID đã tồn tại)
        // -----------------------------------------------------------------

        // 1. Task Images (Chèn hình ảnh)
        // Lỗi FK trước đây sẽ được khắc phục vì Product ID đã tồn tại
        kafkaTemplate.send("product-images", new ImageTask(productId, task.getProductImagesUrls()));

        // 2. Task Shipping (Chèn thông tin vận chuyển)
        // Khắc phục lỗi NullPointerException nếu request.getShipping() là null
        if (request.getShipping() != null) {
            kafkaTemplate.send("product-shipping", new ShippingTask(productId, request.getShipping()));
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

        // -----------------------------------------------------------------
        // PHASE 3: Task Phụ thuộc (Chỉ chạy sau khi Phase 2 thành công)
        // -----------------------------------------------------------------

        // 4. Task Variants
        kafkaTemplate.send("product-variants",
                new VariantTask(productId, request.getVariants(), task.getVariantImagesUrls()));

        // Lưu ý: Nếu bạn muốn Phase 2 và Phase 3 chắc chắn chạy trên các transaction khác nhau (để đảm bảo commit),
        // bạn có thể bắn thêm một Event trung gian sau Phase 2 để trigger Phase 3.
    }
}