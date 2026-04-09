package com.xps.promotion.service;

public final class RedisKeyHelper {
    private RedisKeyHelper() {}

    public static String flashSaleStockKey(String promotionItemId) {
        return "flash_sale_stock:" + promotionItemId;
    }

    public static String userBuyCountKey(String userId, String promotionItemId) {
        return "user_buy_count:" + userId + ":" + promotionItemId;
    }
}
