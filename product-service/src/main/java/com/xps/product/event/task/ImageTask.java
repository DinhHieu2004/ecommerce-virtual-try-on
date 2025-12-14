package com.xps.product.event.task;

import java.util.List;

import com.xps.product.Entity.Product;
import com.xps.product.dto.request.ProductImageRequest;

import lombok.*;
import lombok.experimental.FieldDefaults;
import org.springframework.web.multipart.MultipartFile;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ImageTask {
    String productId;
    List<String> images;
}
