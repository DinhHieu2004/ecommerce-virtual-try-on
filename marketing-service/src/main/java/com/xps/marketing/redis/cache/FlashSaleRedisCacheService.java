package com.xps.marketing.redis.cache;

import java.time.Duration;

import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import com.xps.marketing.service.RedisKeyHelper;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class FlashSaleRedisCacheService {
    RedisTemplate<String, Object> redisTemplate;

    public Long incrementUserBuyCount(String userId, String promotionItemId, long delta) {
        return redisTemplate.opsForValue().increment(RedisKeyHelper.userBuyCountKey(userId, promotionItemId), delta);
    }

    public void expireUserBuyCount(String userId, String promotionItemId, Duration ttl) {
        redisTemplate.expire(RedisKeyHelper.userBuyCountKey(userId, promotionItemId), ttl);
    }

    public Long incrementFlashSaleStock(String promotionItemId, long delta) {
        return redisTemplate.opsForValue().increment(RedisKeyHelper.flashSaleStockKey(promotionItemId), delta);
    }

    public void setFlashSaleStock(String promotionItemId, int availableStock) {
        redisTemplate.opsForValue().set(RedisKeyHelper.flashSaleStockKey(promotionItemId), availableStock);
    }

    public boolean hasFlashSaleStock(String promotionItemId) {
        return Boolean.TRUE.equals(redisTemplate.hasKey(RedisKeyHelper.flashSaleStockKey(promotionItemId)));
    }

    public Object getFlashSaleStock(String promotionItemId) {
        return redisTemplate.opsForValue().get(RedisKeyHelper.flashSaleStockKey(promotionItemId));
    }
}
