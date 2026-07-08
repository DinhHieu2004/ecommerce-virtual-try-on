package com.xps.marketing.service;

import java.util.Comparator;
import java.util.List;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.marketing.dto.request.CollectionItemRequest;
import com.xps.marketing.dto.request.CollectionUpsertRequest;
import com.xps.marketing.dto.response.CollectionItemResponse;
import com.xps.marketing.dto.response.CollectionResponse;
import com.xps.marketing.entity.CollectionOwnerType;
import com.xps.marketing.entity.CollectionPlacement;
import com.xps.marketing.entity.CollectionStatus;
import com.xps.marketing.entity.MarketingCollection;
import com.xps.marketing.entity.MarketingCollectionItem;
import com.xps.marketing.exception.AppException;
import com.xps.marketing.exception.ErrorCode;
import com.xps.marketing.repository.MarketingCollectionItemRepository;
import com.xps.marketing.repository.MarketingCollectionRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class MarketingCollectionService {
    MarketingCollectionRepository collectionRepository;
    MarketingCollectionItemRepository itemRepository;

    @Transactional(readOnly = true)
    public List<CollectionResponse> listAdminCollections() {
        return collectionRepository.findAllWithItems().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CollectionResponse> listHomeFeatured() {
        return collectionRepository
                .findActiveByPlacement(CollectionPlacement.HOME_FEATURED, CollectionStatus.ACTIVE)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CollectionResponse> listShopCollections(String shopId) {
        return collectionRepository
                .findByOwnerAndStatus(CollectionOwnerType.SHOP, shopId, CollectionStatus.ACTIVE)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CollectionResponse> listMyShopCollections(String shopId) {
        requireShopId(shopId);
        return collectionRepository.findByOwner(CollectionOwnerType.SHOP, shopId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public CollectionResponse detail(String collectionId) {
        return toResponse(findCollection(collectionId));
    }

    @Transactional
    public CollectionResponse createAdminCollection(CollectionUpsertRequest request) {
        MarketingCollection collection = buildCollection(request, CollectionOwnerType.ADMIN, null);
        collection.setCreatedBy(getCurrentUserId());
        return toResponse(collectionRepository.save(collection));
    }

    @Transactional
    public CollectionResponse createShopCollection(CollectionUpsertRequest request) {
        requireShopId(request.getShopId());
        MarketingCollection collection = buildCollection(request, CollectionOwnerType.SHOP, request.getShopId());
        collection.setCreatedBy(getCurrentUserId());
        return toResponse(collectionRepository.save(collection));
    }

    @Transactional
    public CollectionResponse updateAdminCollection(String collectionId, CollectionUpsertRequest request) {
        MarketingCollection collection = findCollection(collectionId);
        apply(collection, request);
        collection.setOwnerType(CollectionOwnerType.ADMIN);
        collection.setOwnerId(null);
        return toResponse(collectionRepository.save(collection));
    }

    @Transactional
    public CollectionResponse updateShopCollection(String collectionId, CollectionUpsertRequest request) {
        requireShopId(request.getShopId());
        MarketingCollection collection = findCollection(collectionId);
        collection.setOwnerType(CollectionOwnerType.SHOP);
        collection.setOwnerId(request.getShopId());
        apply(collection, request);
        return toResponse(collectionRepository.save(collection));
    }

    @Transactional
    public void delete(String collectionId) {
        MarketingCollection collection = findCollection(collectionId);
        collectionRepository.delete(collection);
    }

    @Transactional
    public CollectionResponse activate(String collectionId) {
        MarketingCollection collection = findCollection(collectionId);
        collection.setStatus(CollectionStatus.ACTIVE);
        return toResponse(collectionRepository.save(collection));
    }

    @Transactional
    public CollectionResponse deactivate(String collectionId) {
        MarketingCollection collection = findCollection(collectionId);
        collection.setStatus(CollectionStatus.DISABLED);
        return toResponse(collectionRepository.save(collection));
    }

    @Transactional
    public CollectionResponse addItem(String collectionId, CollectionItemRequest request) {
        MarketingCollection collection = findCollection(collectionId);
        MarketingCollectionItem item = itemRepository
                .findByCollectionCollectionIdAndProductId(collectionId, request.getProductId())
                .orElseGet(() -> MarketingCollectionItem.builder()
                        .collection(collection)
                        .productId(request.getProductId())
                        .build());

        item.setShopId(request.getShopId());
        item.setSortOrder(request.getSortOrder() == null ? 0 : request.getSortOrder());
        itemRepository.save(item);
        return toResponse(findCollection(collectionId));
    }

    @Transactional
    public CollectionResponse removeItem(String collectionId, String productId) {
        MarketingCollectionItem item = itemRepository
                .findByCollectionCollectionIdAndProductId(collectionId, productId)
                .orElseThrow(() -> new AppException(ErrorCode.COLLECTION_ITEM_NOT_FOUND));
        itemRepository.delete(item);
        return toResponse(findCollection(collectionId));
    }

    private MarketingCollection buildCollection(
            CollectionUpsertRequest request, CollectionOwnerType ownerType, String ownerId) {
        MarketingCollection collection = new MarketingCollection();
        collection.setOwnerType(ownerType);
        collection.setOwnerId(ownerId);
        apply(collection, request);
        return collection;
    }

    private void apply(MarketingCollection collection, CollectionUpsertRequest request) {
        collection.setTitle(request.getTitle());
        collection.setSubtitle(request.getSubtitle());
        collection.setDescription(request.getDescription());
        collection.setImageUrl(request.getImageUrl());
        collection.setTargetUrl(request.getTargetUrl());
        collection.setPlacement(request.getPlacement());
        collection.setStatus(request.getStatus() == null ? CollectionStatus.DRAFT : request.getStatus());
        collection.setSortOrder(request.getSortOrder() == null ? 0 : request.getSortOrder());
    }

    private MarketingCollection findCollection(String collectionId) {
        return collectionRepository
                .findWithItemsById(collectionId)
                .orElseThrow(() -> new AppException(ErrorCode.COLLECTION_NOT_FOUND));
    }

    private CollectionResponse toResponse(MarketingCollection collection) {
        List<CollectionItemResponse> items = collection.getItems() == null
                ? List.of()
                : collection.getItems().stream()
                        .sorted(Comparator.comparing(
                                MarketingCollectionItem::getSortOrder, Comparator.nullsLast(Integer::compareTo)))
                        .map(this::toItemResponse)
                        .toList();

        return CollectionResponse.builder()
                .collectionId(collection.getCollectionId())
                .ownerType(collection.getOwnerType())
                .ownerId(collection.getOwnerId())
                .title(collection.getTitle())
                .subtitle(collection.getSubtitle())
                .description(collection.getDescription())
                .imageUrl(collection.getImageUrl())
                .targetUrl(collection.getTargetUrl())
                .placement(collection.getPlacement())
                .status(collection.getStatus())
                .sortOrder(collection.getSortOrder())
                .createdBy(collection.getCreatedBy())
                .createdAt(collection.getCreatedAt())
                .updatedAt(collection.getUpdatedAt())
                .items(items)
                .build();
    }

    private CollectionItemResponse toItemResponse(MarketingCollectionItem item) {
        return CollectionItemResponse.builder()
                .itemId(item.getItemId())
                .productId(item.getProductId())
                .shopId(item.getShopId())
                .sortOrder(item.getSortOrder())
                .createdAt(item.getCreatedAt())
                .build();
    }

    private void requireShopId(String shopId) {
        if (shopId == null || shopId.isBlank()) {
            throw new AppException(ErrorCode.SHOP_ID_REQUIRED);
        }
    }

    private String getCurrentUserId() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }
}
