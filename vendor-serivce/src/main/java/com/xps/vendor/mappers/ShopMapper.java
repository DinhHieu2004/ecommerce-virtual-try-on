package com.xps.vendor.mappers;

import com.xps.vendor.dto.requests.ShopRequest;
import com.xps.vendor.dto.responses.ShopResponse;
import com.xps.vendor.entity.Shop;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface ShopMapper {

    Shop toShop(ShopRequest request);
    ShopResponse toShopResponse(Shop shop);
}
