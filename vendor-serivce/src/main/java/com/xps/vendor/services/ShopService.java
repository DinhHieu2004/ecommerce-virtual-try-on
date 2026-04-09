package com.xps.vendor.services;

import java.time.Duration;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.xps.vendor.dto.requests.ShopRequest;
import com.xps.vendor.dto.responses.ShopResponse;
import com.xps.vendor.entity.Shop;
import com.xps.vendor.entity.ShopStatus;
import com.xps.vendor.mappers.ShopMapper;
import com.xps.vendor.repositories.ShopRepository;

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

    public ShopResponse createShop(ShopRequest request) {

        String userId = SecurityContextHolder.getContext().getAuthentication().getName();

        Shop shop = shopMapper.toShop(request);
        shop.setOwnerId(userId);
        shop.setStatus(ShopStatus.ACTIVE);

        Shop savedShop = shopRepository.save(shop);
        cacheShopId(userId, savedShop.getShopId());

        return shopMapper.toShopResponse(savedShop);
    }

    public ShopResponse getMyShop() {
        String userId = SecurityContextHolder.getContext().getAuthentication().getName();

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

    private void cacheShopId(String userId, String shopId) {
        redisTemplate.opsForValue().set(buildShopCacheKey(userId), shopId, SHOP_CACHE_TTL);
    }

    private String buildShopCacheKey(String userId) {
        return SHOP_CACHE_KEY_PREFIX + userId;
    }
}
