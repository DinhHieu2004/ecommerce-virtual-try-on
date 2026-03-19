package com.xps.vendor.services;

import com.xps.vendor.dto.requests.ShopRequest;
import com.xps.vendor.dto.responses.ShopResponse;
import com.xps.vendor.entity.Shop;
import com.xps.vendor.entity.ShopStatus;
import com.xps.vendor.mappers.ShopMapper;
import com.xps.vendor.repositories.ShopRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@FieldDefaults( level = AccessLevel.PRIVATE, makeFinal = true)
public class ShopService {
    ShopRepository shopRepository;
    ShopMapper shopMapper;


    public ShopResponse createShop(ShopRequest request){

        String userId = SecurityContextHolder.getContext().getAuthentication().getName();

        Shop shop = shopMapper.toShop(request);
        shop.setOwnerId(userId);
        shop.setStatus(ShopStatus.ACTIVE);

        return shopMapper.toShopResponse(shopRepository.save(shop));

    }

}
