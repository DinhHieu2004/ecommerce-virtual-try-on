package com.xps.vendor.services;

import java.time.Duration;

import org.springframework.data.redis.core.StringRedisTemplate;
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

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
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

        Shop savedShop = shopRepository.save(shop);
        cacheShopId(userId, savedShop.getShopId());

        return shopMapper.toShopResponse(savedShop);
    }

    public ShopResponse getMyShop() {
        String userId = getCurrentUserId();

        String cachedShopId = redisTemplate.opsForValue().get(buildShopCacheKey(userId));
        if (cachedShopId != null && !cachedShopId.isBlank()) {
            Shop cachedShop = shopRepository.findById(cachedShopId).orElse(null);
            if (cachedShop != null) {
                cacheShopId(userId, cachedShop.getShopId());
                return shopMapper.toShopResponse(cachedShop);
            }
        }

        Shop shop = shopRepository.findByOwnerId(userId).orElse(null);
        if (shop == null) {
            redisTemplate.delete(buildShopCacheKey(userId));
            return null;
        }

        cacheShopId(userId, shop.getShopId());
        return shopMapper.toShopResponse(shop);
    }

    public ShopResponse getShopById(String shopId) {
        Shop shop = shopRepository.findById(shopId).orElseThrow(() -> new AppException(ErrorCode.SHOP_NOT_FOUND));
        return shopMapper.toShopResponse(shop);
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
        shopRepository.delete(shop);
        redisTemplate.delete(buildShopCacheKey(userId));
    }

    private String getCurrentUserId() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    private void cacheShopId(String userId, String shopId) {
        redisTemplate.opsForValue().set(buildShopCacheKey(userId), shopId, SHOP_CACHE_TTL);
    }

    private String buildShopCacheKey(String userId) {
        return SHOP_CACHE_KEY_PREFIX + userId;
    }
}
