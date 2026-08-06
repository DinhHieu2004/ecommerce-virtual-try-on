package com.xps.marketing.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.xps.marketing.dto.ApiResponse;
import com.xps.marketing.dto.request.CollectionItemRequest;
import com.xps.marketing.dto.request.CollectionUpsertRequest;
import com.xps.marketing.dto.response.CollectionResponse;
import com.xps.marketing.dto.response.FileUploadResponse;
import com.xps.marketing.service.MarketingCollectionService;
import com.xps.marketing.service.MarketingFileService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class MarketingCollectionController {
    private static final String ADMIN_COLLECTION_VIEW =
            "hasAnyAuthority('PROMOTION_VIEW','ROLE_ADMIN','ROLE_SUPER_ADMIN','ROLE_MARKETING_ADMIN')";
    private static final String ADMIN_COLLECTION_CREATE =
            "hasAnyAuthority('PROMOTION_CREATE','ROLE_ADMIN','ROLE_SUPER_ADMIN','ROLE_MARKETING_ADMIN')";
    private static final String ADMIN_COLLECTION_UPDATE =
            "hasAnyAuthority('PROMOTION_UPDATE','ROLE_ADMIN','ROLE_SUPER_ADMIN','ROLE_MARKETING_ADMIN')";
    private static final String ADMIN_COLLECTION_DELETE =
            "hasAnyAuthority('PROMOTION_DELETE','ROLE_ADMIN','ROLE_SUPER_ADMIN','ROLE_MARKETING_ADMIN')";
    private static final String SELLER_COLLECTION_ACCESS = "isAuthenticated()";

    MarketingCollectionService collectionService;
    MarketingFileService fileService;

    @GetMapping("/collections/home-featured")
    ApiResponse<List<CollectionResponse>> homeFeatured() {
        return ApiResponse.<List<CollectionResponse>>builder()
                .result(collectionService.listHomeFeatured())
                .build();
    }

    @GetMapping("/collections/{collectionId}")
    ApiResponse<CollectionResponse> detail(@PathVariable String collectionId) {
        return ApiResponse.<CollectionResponse>builder()
                .result(collectionService.detail(collectionId))
                .build();
    }

    @GetMapping("/shops/{shopId}/collections")
    ApiResponse<List<CollectionResponse>> shopCollections(@PathVariable String shopId) {
        return ApiResponse.<List<CollectionResponse>>builder()
                .result(collectionService.listShopCollections(shopId))
                .build();
    }

    @GetMapping("/admin/collections")
    @PreAuthorize(ADMIN_COLLECTION_VIEW)
    ApiResponse<List<CollectionResponse>> listAdminCollections() {
        return ApiResponse.<List<CollectionResponse>>builder()
                .result(collectionService.listAdminCollections())
                .build();
    }

    @PostMapping("/admin/collections")
    @PreAuthorize(ADMIN_COLLECTION_CREATE)
    ApiResponse<CollectionResponse> createAdminCollection(@RequestBody @Valid CollectionUpsertRequest request) {
        return ApiResponse.<CollectionResponse>builder()
                .result(collectionService.createAdminCollection(request))
                .build();
    }

    @PostMapping(value = "/admin/collections/upload-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize(ADMIN_COLLECTION_CREATE + " or " + ADMIN_COLLECTION_UPDATE)
    ApiResponse<FileUploadResponse> uploadAdminCollectionImage(@RequestParam("file") MultipartFile file) {
        return ApiResponse.<FileUploadResponse>builder()
                .result(fileService.uploadImage(file))
                .build();
    }

    @PutMapping("/admin/collections/{collectionId}")
    @PreAuthorize(ADMIN_COLLECTION_UPDATE)
    ApiResponse<CollectionResponse> updateAdminCollection(
            @PathVariable String collectionId, @RequestBody @Valid CollectionUpsertRequest request) {
        return ApiResponse.<CollectionResponse>builder()
                .result(collectionService.updateAdminCollection(collectionId, request))
                .build();
    }

    @DeleteMapping("/admin/collections/{collectionId}")
    @PreAuthorize(ADMIN_COLLECTION_DELETE)
    ApiResponse<Void> deleteAdminCollection(@PathVariable String collectionId) {
        collectionService.delete(collectionId);
        return ApiResponse.<Void>builder().build();
    }

    @PostMapping("/admin/collections/{collectionId}/activate")
    @PreAuthorize(ADMIN_COLLECTION_UPDATE)
    ApiResponse<CollectionResponse> activateAdminCollection(@PathVariable String collectionId) {
        return ApiResponse.<CollectionResponse>builder()
                .result(collectionService.activate(collectionId))
                .build();
    }

    @PostMapping("/admin/collections/{collectionId}/deactivate")
    @PreAuthorize(ADMIN_COLLECTION_UPDATE)
    ApiResponse<CollectionResponse> deactivateAdminCollection(@PathVariable String collectionId) {
        return ApiResponse.<CollectionResponse>builder()
                .result(collectionService.deactivate(collectionId))
                .build();
    }

    @PostMapping("/admin/collections/{collectionId}/products")
    @PreAuthorize(ADMIN_COLLECTION_UPDATE)
    ApiResponse<CollectionResponse> addAdminCollectionProduct(
            @PathVariable String collectionId, @RequestBody @Valid CollectionItemRequest request) {
        return ApiResponse.<CollectionResponse>builder()
                .result(collectionService.addItem(collectionId, request))
                .build();
    }

    @DeleteMapping("/admin/collections/{collectionId}/products/{productId}")
    @PreAuthorize(ADMIN_COLLECTION_UPDATE)
    ApiResponse<CollectionResponse> removeAdminCollectionProduct(
            @PathVariable String collectionId, @PathVariable String productId) {
        return ApiResponse.<CollectionResponse>builder()
                .result(collectionService.removeItem(collectionId, productId))
                .build();
    }

    @GetMapping("/my-shop/collections")
    @PreAuthorize(SELLER_COLLECTION_ACCESS)
    ApiResponse<List<CollectionResponse>> listMyShopCollections(@RequestParam String shopId) {
        return ApiResponse.<List<CollectionResponse>>builder()
                .result(collectionService.listMyShopCollections(shopId))
                .build();
    }

    @PostMapping("/my-shop/collections")
    @PreAuthorize(SELLER_COLLECTION_ACCESS)
    ApiResponse<CollectionResponse> createMyShopCollection(@RequestBody @Valid CollectionUpsertRequest request) {
        return ApiResponse.<CollectionResponse>builder()
                .result(collectionService.createShopCollection(request))
                .build();
    }

    @PostMapping(value = "/my-shop/collections/upload-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize(SELLER_COLLECTION_ACCESS)
    ApiResponse<FileUploadResponse> uploadMyShopCollectionImage(@RequestParam("file") MultipartFile file) {
        return ApiResponse.<FileUploadResponse>builder()
                .result(fileService.uploadImage(file))
                .build();
    }

    @PutMapping("/my-shop/collections/{collectionId}")
    @PreAuthorize(SELLER_COLLECTION_ACCESS)
    ApiResponse<CollectionResponse> updateMyShopCollection(
            @PathVariable String collectionId, @RequestBody @Valid CollectionUpsertRequest request) {
        return ApiResponse.<CollectionResponse>builder()
                .result(collectionService.updateShopCollection(collectionId, request))
                .build();
    }

    @DeleteMapping("/my-shop/collections/{collectionId}")
    @PreAuthorize(SELLER_COLLECTION_ACCESS)
    ApiResponse<Void> deleteMyShopCollection(@PathVariable String collectionId) {
        collectionService.delete(collectionId);
        return ApiResponse.<Void>builder().build();
    }

    @PostMapping("/my-shop/collections/{collectionId}/products")
    @PreAuthorize(SELLER_COLLECTION_ACCESS)
    ApiResponse<CollectionResponse> addMyShopCollectionProduct(
            @PathVariable String collectionId, @RequestBody @Valid CollectionItemRequest request) {
        return ApiResponse.<CollectionResponse>builder()
                .result(collectionService.addItem(collectionId, request))
                .build();
    }

    @DeleteMapping("/my-shop/collections/{collectionId}/products/{productId}")
    @PreAuthorize(SELLER_COLLECTION_ACCESS)
    ApiResponse<CollectionResponse> removeMyShopCollectionProduct(
            @PathVariable String collectionId, @PathVariable String productId) {
        return ApiResponse.<CollectionResponse>builder()
                .result(collectionService.removeItem(collectionId, productId))
                .build();
    }
}
