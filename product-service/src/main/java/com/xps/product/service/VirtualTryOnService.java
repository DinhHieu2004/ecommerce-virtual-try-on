package com.xps.product.service;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Locale;
import javax.imageio.ImageIO;

import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.util.StringUtils;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import com.xps.product.configuration.VirtualTryOnProperties;
import com.xps.product.dto.response.VirtualTryOnResponse;
import com.xps.product.exception.AppException;
import com.xps.product.exception.ErrorCode;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class VirtualTryOnService {

    RestTemplate virtualTryOnRestTemplate;
    VirtualTryOnProperties properties;

    public VirtualTryOnResponse tryOn(MultipartFile userImage, MultipartFile productImage, String tryOnType) {
        byte[] userImageBytes = validateAndReadUserImage(userImage);
        String bodyType = resolveBodyType(tryOnType);
        DownloadedImage selectedProductImage = validateAndReadProductImage(productImage);

        return invokeExternalApi(userImage, userImageBytes, selectedProductImage, bodyType);
    }

    private VirtualTryOnResponse invokeExternalApi(
            MultipartFile userImage, byte[] userImageBytes, DownloadedImage productImage, String bodyType) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add(
                    "image1",
                    new HttpEntity<>(
                            toResource(userImageBytes),
                            buildPartHeaders(
                                    "image1",
                                    safeFilename(userImage.getOriginalFilename(), "user-image"),
                                    resolveMediaType(userImage.getContentType(), userImageBytes))));
            body.add(
                    "image2",
                    new HttpEntity<>(
                            toResource(productImage.bytes()),
                            buildPartHeaders(
                                    "image2",
                                    productImage.filename(),
                                    productImage.mediaType() == null
                                            ? MediaType.IMAGE_JPEG
                                            : productImage.mediaType())));
            body.add("text", new HttpEntity<>(bodyType, buildPartHeaders("text", null, MediaType.TEXT_PLAIN)));

            ResponseEntity<byte[]> response = virtualTryOnRestTemplate.exchange(
                    properties.getUrl(), HttpMethod.POST, new HttpEntity<>(body, headers), byte[].class);

            byte[] imageBytes = response.getBody();
            if (!isReadableImage(imageBytes)) {
                throw new AppException(ErrorCode.EXTERNAL_AI_ERROR);
            }
            MediaType mediaType = response.getHeaders().getContentType();
            if (!isImageMediaType(mediaType)) {
                mediaType = MediaType.IMAGE_JPEG;
            }
            return VirtualTryOnResponse.builder()
                    .image(imageBytes)
                    .mediaType(mediaType)
                    .build();
        } catch (ResourceAccessException exception) {
            if (isTimeout(exception)) {
                throw new AppException(ErrorCode.EXTERNAL_AI_TIMEOUT);
            }
            log.warn("Virtual try-on external request failed", exception);
            throw new AppException(ErrorCode.EXTERNAL_AI_ERROR);
        } catch (HttpStatusCodeException exception) {
            log.warn("Virtual try-on external API returned HTTP {}", exception.getStatusCode(), exception);
            throw new AppException(ErrorCode.EXTERNAL_AI_ERROR);
        } catch (RuntimeException exception) {
            if (exception instanceof AppException) {
                throw exception;
            }
            log.warn("Virtual try-on external request failed unexpectedly", exception);
            throw new AppException(ErrorCode.EXTERNAL_AI_ERROR);
        }
    }

    private byte[] validateAndReadUserImage(MultipartFile userImage) {
        if (userImage == null || userImage.isEmpty()) {
            throw new AppException(ErrorCode.INVALID_IMAGE_UPLOAD);
        }

        try {
            byte[] bytes = userImage.getBytes();
            if (bytes.length == 0 || ImageIO.read(new ByteArrayInputStream(bytes)) == null) {
                throw new AppException(ErrorCode.INVALID_IMAGE_UPLOAD);
            }
            return bytes;
        } catch (IOException exception) {
            throw new AppException(ErrorCode.INVALID_IMAGE_UPLOAD);
        }
    }

    private DownloadedImage validateAndReadProductImage(MultipartFile productImage) {
        if (productImage == null || productImage.isEmpty()) {
            throw new AppException(ErrorCode.PRODUCT_IMAGE_INVALID);
        }

        try {
            byte[] bytes = productImage.getBytes();
            if (!isReadableImage(bytes)) {
                throw new AppException(ErrorCode.PRODUCT_IMAGE_INVALID);
            }

            MediaType mediaType = resolveMediaType(productImage.getContentType(), bytes);
            String filename = safeFilename(productImage.getOriginalFilename(), "product-image");
            return new DownloadedImage(bytes, mediaType, filename);
        } catch (IOException exception) {
            throw new AppException(ErrorCode.PRODUCT_IMAGE_INVALID);
        }
    }

    private String resolveBodyType(String tryOnType) {
        if (!StringUtils.hasText(tryOnType)) {
            throw new AppException(ErrorCode.UNSUPPORTED_CATEGORY);
        }

        String normalized = tryOnType.trim().toLowerCase(Locale.ROOT);
        if (!"upper_body".equals(normalized) && !"lower_body".equals(normalized)) {
            throw new AppException(ErrorCode.UNSUPPORTED_CATEGORY);
        }

        return normalized;
    }

    private MediaType resolveMediaType(String contentType, byte[] bytes) {
        if (StringUtils.hasText(contentType)) {
            try {
                MediaType parsed = MediaType.parseMediaType(contentType);
                if (isImageMediaType(parsed)) {
                    return parsed;
                }
            } catch (IllegalArgumentException exception) {
                // Fall through to sniffing the bytes.
            }
        }

        if (bytes != null && bytes.length > 0) {
            if (isReadableImage(bytes)) {
                return MediaType.IMAGE_JPEG;
            }
        }

        return MediaType.IMAGE_JPEG;
    }

    private boolean isImageMediaType(MediaType mediaType) {
        return mediaType != null
                && (mediaType.isCompatibleWith(MediaType.IMAGE_JPEG)
                        || mediaType.isCompatibleWith(MediaType.IMAGE_PNG));
    }

    private boolean isReadableImage(byte[] bytes) {
        if (bytes == null || bytes.length == 0) {
            return false;
        }

        try {
            return ImageIO.read(new ByteArrayInputStream(bytes)) != null;
        } catch (IOException exception) {
            return false;
        }
    }

    private HttpHeaders buildPartHeaders(String name, String filename, MediaType mediaType) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(mediaType);
        ContentDisposition.Builder builder = ContentDisposition.formData().name(name);
        if (filename != null) {
            builder.filename(filename);
        }
        headers.setContentDisposition(builder.build());
        return headers;
    }

    private ByteArrayResource toResource(byte[] bytes) {
        return new ByteArrayResource(bytes) {
            @Override
            public String getFilename() {
                return "part";
            }
        };
    }

    private boolean isTimeout(Throwable throwable) {
        Throwable current = throwable;
        while (current != null) {
            if (current instanceof java.net.SocketTimeoutException) {
                return true;
            }
            String message = current.getMessage();
            if (message != null && message.toLowerCase(Locale.ROOT).contains("timed out")) {
                return true;
            }
            current = current.getCause();
        }
        return false;
    }

    private String safeFilename(String originalFilename, String fallback) {
        if (!StringUtils.hasText(originalFilename)) {
            return fallback;
        }
        String filename = originalFilename.trim();
        filename = filename.replace("\\", "/");
        int slash = filename.lastIndexOf('/');
        if (slash >= 0 && slash < filename.length() - 1) {
            filename = filename.substring(slash + 1);
        }
        if (!StringUtils.hasText(filename)) {
            return fallback;
        }
        return filename;
    }

    private record DownloadedImage(byte[] bytes, MediaType mediaType, String filename) {}
}
