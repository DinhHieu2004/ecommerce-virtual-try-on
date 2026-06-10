package com.xps.vendor.mappers;

import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;

import com.xps.vendor.dto.requests.ShopRequest;
import com.xps.vendor.dto.responses.ShopResponse;
import com.xps.vendor.entity.Shop;

@Mapper(componentModel = "spring")
public interface ShopMapper {

    Shop toShop(ShopRequest request);

    ShopResponse toShopResponse(Shop shop);

    void updateShop(@MappingTarget Shop shop, ShopRequest request);
}
