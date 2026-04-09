package com.xps.order.services;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

import jakarta.transaction.Transactional;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.order.kafka.dto.OrderEvent;
import com.xps.order.dto.PurchaseCheckResponse;
import com.xps.order.dto.request.PromotionPricingRequest;
import com.xps.order.dto.requests.OrderItemRequest;
import com.xps.order.dto.requests.OrderRequest;
import com.xps.order.dto.requests.ReceiverInfoRequest;
import com.xps.order.dto.response.PromotionPricingResponse;
import com.xps.order.dto.responses.OrderItemResponse;
import com.xps.order.dto.responses.OrderItemSummaryResponse;
import com.xps.order.dto.responses.OrderPreviewGroupResponse;
import com.xps.order.dto.responses.OrderPreviewItemResponse;
import com.xps.order.dto.responses.OrderPreviewResponse;
import com.xps.order.dto.responses.OrderResponse;
import com.xps.order.dto.responses.OrderSummaryResponse;
import com.xps.order.entity.*;
import com.xps.order.exception.AppException;
import com.xps.order.exception.ErrorCode;
import com.xps.order.mappers.OrderItemMapper;
import com.xps.order.mappers.OrderMapper;
import com.xps.order.mappers.ReceiverInfoMapper;
import com.xps.order.repositories.OrderItemRepository;
import com.xps.order.repositories.OrderRepository;
import com.xps.order.repositories.OutboxEventRepository;
import com.xps.order.repositories.ProductPriceMirrorRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class OrderService {

    OrderRepository orderRepository;
    OrderItemRepository orderItemRepository;
    OrderMapper orderMapper;
    OrderItemMapper orderItemMapper;
    OutboxEventRepository outboxEventRepository;
    ObjectMapper objectMapper;
    ReceiverInfoMapper receiverInfoMapper;
    ProductPriceMirrorRepository productPriceMirrorRepository;
    PromotionPricingService promotionPricingService;

    public OrderResponse getMyOrder() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        String userId = authentication.getName();

        return null;
    }

    public PurchaseCheckResponse hasUserPurchasedProduct(String userId, String productId) {
        if (userId == null || userId.isBlank() || productId == null || productId.isBlank()) {
            return PurchaseCheckResponse.builder().purchased(false).build();
        }

        List<Order> orders =
                orderRepository.findByUserIdAndProductIdAndStatus(userId, productId, OrderStatus.COMPLETED);

        if (orders == null || orders.isEmpty()) {
            return PurchaseCheckResponse.builder().purchased(false).build();
        }

        Order chosen = orders.stream()
                .filter(o -> o.getCreatedAt() != null)
                .max(Comparator.comparing(Order::getCreatedAt))
                .orElse(orders.get(0));

        return PurchaseCheckResponse.builder()
                .purchased(true)
                .orderId(chosen.getOrderId())
                .purchasedAt(chosen.getCreatedAt())
                .build();
    }

    public OrderPreviewResponse previewOrder(OrderRequest request) {
        List<OrderItemRequest> items = validateAndExtractItems(request);
        Map<String, List<OrderItemRequest>> grouped = groupItemsByShop(items);

        List<OrderPreviewGroupResponse> groups = grouped.entrySet().stream()
                .map(entry -> previewGroup(entry.getKey(), entry.getValue()))
                .toList();

        BigDecimal totalAmount =
                groups.stream().map(OrderPreviewGroupResponse::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalDiscount = groups.stream()
                .map(OrderPreviewGroupResponse::getTotalDiscount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalPrice =
                groups.stream().map(OrderPreviewGroupResponse::getTotalPrice).reduce(BigDecimal.ZERO, BigDecimal::add);

        return OrderPreviewResponse.builder()
                .totalAmount(totalAmount)
                .totalDiscount(totalDiscount)
                .totalPrice(totalPrice)
                .groups(groups)
                .build();
    }

    @Transactional
    public List<OrderResponse> createOrder(OrderRequest request) throws Exception {
        List<OrderItemRequest> items = validateAndExtractItems(request);
        Map<String, List<OrderItemRequest>> grouped = groupItemsByShop(items);

        List<OrderResponse> responses = new ArrayList<>();

        ReceiverInfoRequest r = request.getReceiverInfo();

        if (r == null) {
            throw new AppException(ErrorCode.ADDRESS_IS_NULL);
        }

        ReceiverInfo receiverInfo = receiverInfoMapper.toReceiverInfo(r);

        for (Map.Entry<String, List<OrderItemRequest>> entry : grouped.entrySet()) {
            final String shopId = entry.getKey();
            List<OrderItemRequest> shopItems = entry.getValue();

            Order order = orderRepository.save(Order.builder()
                    .status(OrderStatus.PENDING)
                    .createdAt(Instant.now())
                    .receiverInfo(receiverInfo)
                    .userId(getMyUserId())
                    .build());
            final Order orderRef = order;
            Map<String, PromotionPricingResponse.ItemPricing> quotedPricingByVariantAndQuantity =
                    quotePromotionPricing(shopItems);

            List<OrderItem> itemsEntity = shopItems.stream()
                    .map(ir -> {
                        PricedOrderItem pricedItem = priceOrderItem(ir, quotedPricingByVariantAndQuantity);

                        OrderItem.OrderItemBuilder b = OrderItem.builder()
                                .order(orderRef)
                                .productId(ir.getProductId())
                                .variantInfo(ir.getVariantId())
                                .quantity(ir.getQuantity())
                                .unitPrice(pricedItem.unitPrice())
                                .discountAmount(pricedItem.discountAmount())
                                .finalPrice(pricedItem.finalPrice())
                                .shopId(shopId)
                                .shopName(ir.getShopName());

                        if (ir.getProductName() != null) b.productName(ir.getProductName());
                        if (ir.getProductImage() != null) b.productImage(ir.getProductImage());
                        if (ir.getSkuCode() != null) b.skuCode(ir.getSkuCode());

                        OrderItem oi = b.build();

                        oi.setSubtotal(pricedItem.subtotal());
                        return oi;
                    })
                    .collect(Collectors.toList());

            List<OrderItem> savedItems = orderItemRepository.saveAll(itemsEntity);

            java.math.BigDecimal totalBeforeDiscount = savedItems.stream()
                    .map(i -> i.getSubtotal() == null ? java.math.BigDecimal.ZERO : i.getSubtotal())
                    .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add);
            java.math.BigDecimal totalAfterDiscount = savedItems.stream()
                    .map(i -> i.getFinalPrice() == null ? i.getSubtotal() : i.getFinalPrice())
                    .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add);

            order.setTotalAmount(totalBeforeDiscount);
            order.setTotalPrice(totalAfterDiscount);

            order = orderRepository.save(order);

            OrderEvent fullEvent = OrderEvent.builder()
                    .orderId(order.getOrderId())
                    .items(itemsEntity.stream()
                            .map(i -> new OrderEvent.Item(i.getProductId(), i.getVariantInfo(), i.getQuantity()))
                            .toList())
                    .build();

            // 4. Lưu vào Outbox
            outboxEventRepository.save(OutboxEvent.builder()
                    .aggregateType("ORDER")
                    .aggregateId(order.getOrderId())
                    .type("ORDER_CREATED")
                    .payload(objectMapper.writeValueAsString(fullEvent))
                    .sent(false)
                    .createdAt(Instant.now())
                    .build());

            // Map saved items to response objects
            java.util.List<OrderItemResponse> itemResponses =
                    savedItems.stream().map(orderItemMapper::toItemResponse).collect(Collectors.toList());

            responses.add(OrderResponse.builder()
                    .orderId(order.getOrderId())
                    .createdAt(order.getCreatedAt())
                    .items(itemResponses)
                    .totalAmount(order.getTotalAmount())
                    .totalPrice(order.getTotalPrice())
                    .userId(order.getUserId())
                    .receiverInfoResponse(receiverInfoMapper.toReceiverInfoResponse(order.getReceiverInfo()))
                    .status(order.getStatus() != null ? order.getStatus().name() : null)
                    .build());
        }
        return responses;
    }

    public Optional<OrderResponse> updateOrder(String id, OrderRequest request) {
        Optional<Order> existing = orderRepository.findById(id);
        if (existing.isEmpty()) return Optional.empty();

        Order order = existing.get();
        orderMapper.updateEntityFromRequest(order, request);
        order = orderRepository.save(order);
        return Optional.of(orderMapper.toResponse(order));
    }

    private String getMyUserId() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication.getName();
    }

    private PromotionPricingRequest.Item toPromotionPricingItem(OrderItemRequest request) {
        BigDecimal price = productPriceMirrorRepository.findPriceByVariantId(request.getVariantId());
        if (price == null) {
            throw new AppException(ErrorCode.PRICE_NOT_FOUND);
        }

        return PromotionPricingRequest.Item.builder()
                .productId(request.getProductId())
                .variantId(request.getVariantId())
                .unitPrice(price)
                .quantity(request.getQuantity())
                .build();
    }

    private List<OrderItemRequest> validateAndExtractItems(OrderRequest request) {
        List<OrderItemRequest> items = request.getItems() != null ? request.getItems() : Collections.emptyList();
        if (items.isEmpty()) {
            throw new AppException(ErrorCode.ORDER_ITEMS_EMPTY);
        }
        return items;
    }

    private Map<String, List<OrderItemRequest>> groupItemsByShop(List<OrderItemRequest> items) {
        Map<String, List<OrderItemRequest>> grouped = new LinkedHashMap<>();

        for (OrderItemRequest item : items) {
            if (item.getShopId() == null || item.getShopId().isBlank()) {
                throw new AppException(ErrorCode.SHOP_ID_REQUIRED);
            }

            grouped.computeIfAbsent(item.getShopId(), k -> new ArrayList<>()).add(item);
        }

        return grouped;
    }

    private Map<String, PromotionPricingResponse.ItemPricing> quotePromotionPricing(List<OrderItemRequest> shopItems) {
        return promotionPricingService.quoteByVariantId(PromotionPricingRequest.builder()
                .items(shopItems.stream().map(this::toPromotionPricingItem).toList())
                .build());
    }

    private PricedOrderItem priceOrderItem(
            OrderItemRequest request,
            Map<String, PromotionPricingResponse.ItemPricing> quotedPricingByVariantAndQuantity) {
        BigDecimal price = productPriceMirrorRepository.findPriceByVariantId(request.getVariantId());

        if (price == null) {
            throw new AppException(ErrorCode.PRICE_NOT_FOUND);
        }

        log.info("variantID: {}", request.getVariantId());
        log.info("price from mirror: {}", price);

        PromotionPricingResponse.ItemPricing quotedPricing =
                quotedPricingByVariantAndQuantity.get(request.getVariantId() + ":" + request.getQuantity());
        BigDecimal finalUnitPrice = quotedPricing != null && quotedPricing.getFinalUnitPrice() != null
                ? quotedPricing.getFinalUnitPrice()
                : price;
        BigDecimal subtotal = price.multiply(BigDecimal.valueOf(request.getQuantity()));
        BigDecimal finalPrice = finalUnitPrice.multiply(BigDecimal.valueOf(request.getQuantity()));
        BigDecimal discountAmount = subtotal.subtract(finalPrice).max(BigDecimal.ZERO);

        return new PricedOrderItem(price, subtotal, discountAmount, finalPrice);
    }

    private OrderPreviewGroupResponse previewGroup(String shopId, List<OrderItemRequest> shopItems) {
        Map<String, PromotionPricingResponse.ItemPricing> quotedPricingByVariantAndQuantity =
                quotePromotionPricing(shopItems);

        List<OrderPreviewItemResponse> items = shopItems.stream()
                .map(item -> toPreviewItem(item, priceOrderItem(item, quotedPricingByVariantAndQuantity)))
                .toList();

        BigDecimal totalAmount =
                items.stream().map(OrderPreviewItemResponse::getSubtotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalDiscount = items.stream()
                .map(OrderPreviewItemResponse::getDiscountAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalPrice =
                items.stream().map(OrderPreviewItemResponse::getFinalPrice).reduce(BigDecimal.ZERO, BigDecimal::add);

        return OrderPreviewGroupResponse.builder()
                .shopId(shopId)
                .shopName(shopItems.isEmpty() ? null : shopItems.getFirst().getShopName())
                .totalAmount(totalAmount)
                .totalDiscount(totalDiscount)
                .totalPrice(totalPrice)
                .items(items)
                .build();
    }

    private OrderPreviewItemResponse toPreviewItem(OrderItemRequest request, PricedOrderItem pricedItem) {
        return OrderPreviewItemResponse.builder()
                .productId(request.getProductId())
                .productName(request.getProductName())
                .productImage(request.getProductImage())
                .shopId(request.getShopId())
                .shopName(request.getShopName())
                .skuCode(request.getSkuCode())
                .variantId(request.getVariantId())
                .unitPrice(pricedItem.unitPrice())
                .quantity(request.getQuantity())
                .subtotal(pricedItem.subtotal())
                .discountAmount(pricedItem.discountAmount())
                .finalPrice(pricedItem.finalPrice())
                .build();
    }

    public List<OrderSummaryResponse> getMySummaryOrder() {
        return orderRepository.findAllByUserIdWithItemsOrderByCreatedAtDesc(getMyUserId()).stream()
                .map(this::toSummaryResponse)
                .toList();
    }

    public List<OrderSummaryResponse> getMySummaryOrderByStatus(String status) {
        OrderStatus orderStatus = parseStatus(status);
        return orderRepository
                .findAllByUserIdAndStatusWithItemsOrderByCreatedAtDesc(getMyUserId(), orderStatus)
                .stream()
                .map(this::toSummaryResponse)
                .toList();
    }

    public OrderResponse getMyDetailOrder(String id) {
        String userId = getMyUserId();
        Order order = orderRepository
                .findByOrderIdAndUserIdWithItems(id, userId)
                .orElseThrow(() -> new AppException(ErrorCode.NO_ORDER_ACCESS));
        return toOrderResponse(order);
    }

    private OrderStatus parseStatus(String status) {
        try {
            return OrderStatus.valueOf(status.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new AppException(ErrorCode.INVALID_ORDER_STATUS);
        }
    }

    private OrderSummaryResponse toSummaryResponse(Order order) {
        List<OrderItemSummaryResponse> items =
                Optional.ofNullable(order.getItems()).orElse(Collections.emptyList()).stream()
                        .map(this::toItemSummaryResponse)
                        .toList();

        return OrderSummaryResponse.builder()
                .orderId(order.getOrderId())
                .status(order.getStatus() != null ? order.getStatus().name() : null)
                .createdAt(order.getCreatedAt())
                .items(items)
                .totalAmount(order.getTotalAmount())
                .totalPrice(order.getTotalPrice())
                .build();
    }

    private OrderResponse toOrderResponse(Order order) {
        List<OrderItemResponse> itemResponses =
                Optional.ofNullable(order.getItems()).orElse(Collections.emptyList()).stream()
                        .map(orderItemMapper::toItemResponse)
                        .toList();

        return OrderResponse.builder()
                .orderId(order.getOrderId())
                .receiverInfoResponse(receiverInfoMapper.toReceiverInfoResponse(order.getReceiverInfo()))
                .status(order.getStatus() != null ? order.getStatus().name() : null)
                .userId(order.getUserId())
                .createdAt(order.getCreatedAt())
                .items(itemResponses)
                .totalAmount(order.getTotalAmount())
                .totalPrice(order.getTotalPrice())
                .build();
    }

    private OrderItemSummaryResponse toItemSummaryResponse(OrderItem item) {
        BigDecimal finalPrice = item.getFinalPrice();
        if (finalPrice == null) {
            finalPrice = item.getSubtotal();
        }
        if (finalPrice == null && item.getUnitPrice() != null && item.getQuantity() != null) {
            finalPrice = item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity()));
        }

        return OrderItemSummaryResponse.builder()
                .productId(item.getProductId())
                .productName(item.getProductName())
                .productImage(item.getProductImage())
                .shopName(item.getShopName())
                .shopId(item.getShopId())
                .variantInfo(item.getVariantInfo())
                .quantity(item.getQuantity())
                .finalPrice(finalPrice)
                .build();
    }

    private record PricedOrderItem(
            BigDecimal unitPrice, BigDecimal subtotal, BigDecimal discountAmount, BigDecimal finalPrice) {}
}
