package com.xps.vendor.services;

import java.time.Duration;
import java.util.List;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.xps.vendor.dto.requests.ShopRequest;
import com.xps.vendor.dto.response.FileResponse;
import com.xps.vendor.dto.responses.ShopResponse;
import com.xps.vendor.entity.Shop;
import com.xps.vendor.entity.ShopStatus;
import com.xps.vendor.exception.AppException;
import com.xps.vendor.exception.ErrorCode;
import com.xps.vendor.mappers.ShopMapper;
import com.xps.vendor.repository.ShopRepository;
import com.xps.vendor.repository.httpclient.FileClient;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class ShopService {
    static final String SHOP_CACHE_KEY_PREFIX = "vendor:shop:user:";
    static final Duration SHOP_CACHE_TTL = Duration.ofDays(7);

    ShopRepository shopRepository;
    ShopMapper shopMapper;
    StringRedisTemplate redisTemplate;
    FileClient fileClient;

    public ShopResponse createShop(ShopRequest request) {
        String userId = getCurrentUserId();
        if (shopRepository.existsByOwnerId(userId)) {
            throw new AppException(ErrorCode.SHOP_ALREADY_EXISTS);
        }

        Shop shop = shopMapper.toShop(request);
        shop.setOwnerId(userId);
        shop.setStatus(ShopStatus.ACTIVE);

        Shop savedShop;
        try {
            savedShop = shopRepository.saveAndFlush(shop);
        } catch (DataIntegrityViolationException exception) {
            throw new AppException(ErrorCode.SHOP_ALREADY_EXISTS);
        }
        cacheShopId(userId, savedShop.getShopId());

        return shopMapper.toShopResponse(savedShop);
    }

    public ShopResponse getMyShop() {
        String userId = getCurrentUserId();

        String cachedShopId = getCachedShopId(userId);
        if (cachedShopId != null && !cachedShopId.isBlank()) {
            Shop cachedShop = shopRepository.findById(cachedShopId).orElse(null);
            if (cachedShop != null) {
                cacheShopId(userId, cachedShop.getShopId());
                return shopMapper.toShopResponse(cachedShop);
            }
        }

        Shop shop = shopRepository.findByOwnerId(userId).orElse(null);
        if (shop == null) {
            evictShopId(userId);
            return null;
        }

        cacheShopId(userId, shop.getShopId());
        return shopMapper.toShopResponse(shop);
    }

    public ShopResponse getShopById(String shopId) {
        Shop shop = shopRepository.findById(shopId).orElseThrow(() -> new AppException(ErrorCode.SHOP_NOT_FOUND));
        return shopMapper.toShopResponse(shop);
    }

    public List<ShopResponse> getShopsByOwnerIds(List<String> ownerIds) {
        if (ownerIds == null || ownerIds.isEmpty()) {
            return List.of();
        }

        List<String> cleanedOwnerIds = ownerIds.stream()
                .filter(ownerId -> ownerId != null && !ownerId.isBlank())
                .distinct()
                .toList();
        if (cleanedOwnerIds.isEmpty()) {
            return List.of();
        }

        return shopRepository.findByOwnerIdIn(cleanedOwnerIds).stream()
                .map(shopMapper::toShopResponse)
                .toList();
    }

    public List<ShopResponse> getFeaturedShops(int limit) {
        int pageSize = Math.max(1, Math.min(limit, 12));
        return shopRepository
                .findByStatusOrderByRatingAverageDescCreatedAtDesc(ShopStatus.ACTIVE, PageRequest.of(0, pageSize))
                .stream()
                .map(shopMapper::toShopResponse)
                .toList();
    }

    public ShopResponse updateMyShop(ShopRequest request) {
        String userId = getCurrentUserId();
        Shop shop = shopRepository.findByOwnerId(userId).orElseThrow(() -> new AppException(ErrorCode.SHOP_NOT_FOUND));

        shopMapper.updateShop(shop, request);
        Shop savedShop = shopRepository.save(shop);
        cacheShopId(userId, savedShop.getShopId());
        return shopMapper.toShopResponse(savedShop);
    }

    public ShopResponse updateAvatar(MultipartFile file) {
        String userId = getCurrentUserId();
        Shop shop = shopRepository.findByOwnerId(userId).orElseThrow(() -> new AppException(ErrorCode.SHOP_NOT_FOUND));

        var response = fileClient.uploadMedia(file);
        FileResponse result = response == null ? null : response.getResult();
        if (result == null || result.getUrl() == null || result.getUrl().isBlank()) {
            throw new AppException(ErrorCode.LOAD_IMAGE_FAILED);
        }

        shop.setAvatar(result.getUrl());
        Shop savedShop = shopRepository.save(shop);
        cacheShopId(userId, savedShop.getShopId());
        return shopMapper.toShopResponse(savedShop);
    }

    public void deleteMyShop() {
        String userId = getCurrentUserId();
        Shop shop = shopRepository.findByOwnerId(userId).orElseThrow(() -> new AppException(ErrorCode.SHOP_NOT_FOUND));
        shop.setStatus(ShopStatus.INACTIVE);
        shopRepository.save(shop);
        evictShopId(userId);
    }

    @PreAuthorize("hasAuthority('SHOP_VIEW')")
    public List<ShopResponse> getAdminShops() {
        return shopRepository.findAll().stream().map(shopMapper::toShopResponse).toList();
    }

    @PreAuthorize("hasAuthority('SHOP_LOCK')")
    public ShopResponse updateAdminShopStatus(String shopId, ShopStatus status) {
        if (status == null) {
            throw new AppException(ErrorCode.INVALID_KEY);
        }

        Shop shop = shopRepository.findById(shopId).orElseThrow(() -> new AppException(ErrorCode.SHOP_NOT_FOUND));
        shop.setStatus(status);
        Shop savedShop = shopRepository.save(shop);
        evictShopId(savedShop.getOwnerId());
        return shopMapper.toShopResponse(savedShop);
    }

    private String getCurrentUserId() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    private void cacheShopId(String userId, String shopId) {
        try {
            redisTemplate.opsForValue().set(buildShopCacheKey(userId), shopId, SHOP_CACHE_TTL);
        } catch (RuntimeException exception) {
            log.warn("Unable to cache shop id for user {}", userId, exception);
        }
    }

    private String getCachedShopId(String userId) {
        try {
            return redisTemplate.opsForValue().get(buildShopCacheKey(userId));
        } catch (RuntimeException exception) {
            log.warn("Unable to read shop cache for user {}; falling back to database", userId, exception);
            return null;
        }
    }

    private void evictShopId(String userId) {
        try {
            redisTemplate.delete(buildShopCacheKey(userId));
        } catch (RuntimeException exception) {
            log.warn("Unable to evict shop cache for user {}", userId, exception);
        }
    }

    private String buildShopCacheKey(String userId) {
        return SHOP_CACHE_KEY_PREFIX + userId;
    }
}
