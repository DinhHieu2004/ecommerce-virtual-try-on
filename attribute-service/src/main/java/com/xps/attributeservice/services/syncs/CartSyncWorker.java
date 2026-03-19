package com.xps.attributeservice.services.syncs;

import com.xps.attributeservice.entity.Cart;
import com.xps.attributeservice.entity.CartItem;
import com.xps.attributeservice.entity.CartStatus;
import com.xps.attributeservice.repositories.CartRepository;
import jakarta.transaction.Transactional;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class CartSyncWorker {
    CartRepository cartRepository;

    @Async("cartSyncExecutor")
    @Transactional
    public void syncItemToDb(String userId, String productId, String variantId, Integer quantity, String action) {
        log.info("Worker started for userId: {}, productId: {}, action: {}", userId, productId, action);

        // 1 get cart
        Cart cart = cartRepository
                .findByUserIdAndStatus(userId, CartStatus.ACTIVE)
                .orElseGet(() -> cartRepository.save(Cart.builder()
                        .userId(userId)
                        .status(CartStatus.ACTIVE)
                        .items(new ArrayList<>())
                        .build()));
        // 2 find item
        CartItem item = cart.getItems().stream()
                .filter(i -> i.getProductId().equals(productId) && Objects.equals(i.getVariantId(), variantId))
                .findFirst()
                .orElse(null);

        // 3.handle action
        switch (action) {
            case "ADD" -> {
                if (item != null) item.setQuantity(item.getQuantity() + quantity);
                else cart.getItems().add(createItem(cart, productId, variantId, quantity));
            }
            case "SET" -> {
                if (item != null) item.setQuantity(quantity);
                else cart.getItems().add(createItem(cart, productId, variantId, quantity));
            }
            case "REMOVE" -> {
                if (item != null) cart.getItems().remove(item);
            }
        }
        cartRepository.save(cart);
    }

    private CartItem createItem(Cart cart, String pId, String vId, int qty) {
        return CartItem.builder()
                .cart(cart)
                .productId(pId)
                .variantId(vId)
                .quantity(qty)
                .build();
    }
}
