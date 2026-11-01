package com.xps.order.services;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;
import java.util.stream.Collectors;

import jakarta.transaction.Transactional;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.order.clients.*;
import com.xps.order.dto.PurchaseCheckResponse;
import com.xps.order.dto.identity.UserResponse;
import com.xps.order.dto.payment.CreatePaymentRequest;
import com.xps.order.dto.payment.PaymentCheckoutResponse;
import com.xps.order.dto.payment.PaymentResponse;
import com.xps.order.dto.request.PromotionPricingRequest;
import com.xps.order.dto.request.VoucherUsageRequest;
import com.xps.order.dto.requests.CheckoutVariantDetailsRequest;
import com.xps.order.dto.requests.OrderAdminStatusUpdateRequest;
import com.xps.order.dto.requests.OrderItemRequest;
import com.xps.order.dto.requests.OrderRequest;
import com.xps.order.dto.requests.ReceiverInfoRequest;
import com.xps.order.dto.requests.StockReservationRequest;
import com.xps.order.dto.response.PromotionPricingResponse;
import com.xps.order.dto.responses.AdminDashboardResponse;
import com.xps.order.dto.responses.AdminOrderSummaryResponse;
import com.xps.order.dto.responses.CheckoutVariantDetailsResponse;
import com.xps.order.dto.responses.DashboardAnalyticsResponse;
import com.xps.order.dto.responses.DashboardStatusBreakdownResponse;
import com.xps.order.dto.responses.DashboardTimeSeriesPointResponse;
import com.xps.order.dto.responses.OrderItemSummaryResponse;
import com.xps.order.dto.responses.OrderPreviewGroupResponse;
import com.xps.order.dto.responses.OrderPreviewItemResponse;
import com.xps.order.dto.responses.OrderPreviewResponse;
import com.xps.order.dto.responses.OrderResponse;
import com.xps.order.dto.responses.OrderSummaryResponse;
import com.xps.order.dto.responses.PageResponse;
import com.xps.order.dto.responses.SellerOrderSummaryResponse;
import com.xps.order.dto.responses.TopSellingProductResponse;
import com.xps.order.dto.vendor.ShopResponse;
import com.xps.order.entity.*;
import com.xps.order.exception.AppException;
import com.xps.order.exception.ErrorCode;
import com.xps.order.kafka.dto.OrderEvent;
import com.xps.order.mappers.OrderItemMapper;
import com.xps.order.mappers.OrderMapper;
import com.xps.order.mappers.PromotionPricingMapper;
import com.xps.order.mappers.ReceiverInfoMapper;
import com.xps.order.mappers.StockReservationMapper;
import com.xps.order.pricing.OrderPricingEngine;
import com.xps.order.pricing.OrderPricingResult;
import com.xps.order.repositories.OrderItemRepository;
import com.xps.order.repositories.OrderRepository;
import com.xps.order.repositories.OutboxEventRepository;
import com.xps.order.repositories.ProductPriceMirrorRepository;

import feign.FeignException;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class OrderService {
    private static final int DEFAULT_PAGE = 1;
    private static final int DEFAULT_SIZE = 10;

    OrderRepository orderRepository;
    OrderItemRepository orderItemRepository;
    OrderMapper orderMapper;
    OrderItemMapper orderItemMapper;
    OutboxEventRepository outboxEventRepository;
    ObjectMapper objectMapper;
    ReceiverInfoMapper receiverInfoMapper;
    PromotionPricingMapper promotionPricingMapper;
    StockReservationMapper stockReservationMapper;
    ProductPriceMirrorRepository productPriceMirrorRepository;
    PromotionPricingService promotionPricingService;
    OrderPricingEngine orderPricingEngine;
    ProductClient productClient;
    PaymentClient paymentClient;
    VendorClient vendorClient;
    IdentityClient identityClient;
    PromotionClient promotionClient;
    CheckoutCompensationService checkoutCompensationService;
    OrderLifecycleService orderLifecycleService;
    CheckoutSagaService checkoutSagaService;
    CheckoutSagaPersistenceService checkoutSagaPersistenceService;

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

    public PurchaseCheckResponse hasUserPurchasedOrderItem(String userId, String orderItemId) {
        if (userId == null || userId.isBlank() || orderItemId == null || orderItemId.isBlank()) {
            return PurchaseCheckResponse.builder().purchased(false).build();
        }

        return orderRepository
                .findAllByUserIdAndStatusWithItemsOrderByCreatedAtDesc(userId, OrderStatus.COMPLETED)
                .stream()
                .flatMap(order -> Optional.ofNullable(order.getItems()).orElse(Collections.emptyList()).stream()
                        .filter(item -> orderItemId.equals(item.getOrderItemId()))
                        .map(item -> PurchaseCheckResponse.builder()
                                .purchased(true)
                                .orderItemId(item.getOrderItemId())
                                .orderId(order.getOrderId())
                                .productId(item.getProductId())
                                .shopId(item.getShopId())
                                .purchasedAt(order.getCreatedAt())
                                .build()))
                .findFirst()
                .orElseGet(
                        () -> PurchaseCheckResponse.builder().purchased(false).build());
    }

    public OrderPreviewResponse previewOrder(OrderRequest request) {
        List<OrderItemRequest> items = validateAndExtractItems(request);
        Map<String, List<OrderItemRequest>> grouped = groupItemsByShop(items);

        List<OrderPreviewGroupResponse> groups = grouped.entrySet().stream()
                .map(entry -> previewGroup(entry.getKey(), entry.getValue(), request.getVoucherCode()))
                .toList();

        BigDecimal totalAmount =
                groups.stream().map(OrderPreviewGroupResponse::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalDiscount = groups.stream()
                .map(OrderPreviewGroupResponse::getTotalDiscount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal itemDiscountAmount = groups.stream()
                .map(group -> nvl(group.getItemDiscountAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal orderLevelDiscountAmount = groups.stream()
                .map(group -> nvl(group.getOrderLevelDiscountAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal siteWideDiscountAmount = groups.stream()
                .map(group -> nvl(group.getSiteWideDiscountAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal voucherDiscountAmount = groups.stream()
                .map(group -> nvl(group.getVoucherDiscountAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalPrice =
                groups.stream().map(OrderPreviewGroupResponse::getTotalPrice).reduce(BigDecimal.ZERO, BigDecimal::add);

        return OrderPreviewResponse.builder()
                .totalAmount(totalAmount)
                .totalDiscount(totalDiscount)
                .itemDiscountAmount(itemDiscountAmount)
                .orderLevelDiscountAmount(orderLevelDiscountAmount)
                .siteWideDiscountAmount(siteWideDiscountAmount)
                .voucherDiscountAmount(voucherDiscountAmount)
                .totalPrice(totalPrice)
                .groups(groups)
                .build();
    }

    @Transactional
    public List<OrderResponse> createOrder(OrderRequest request) throws Exception {
        List<OrderItemRequest> items = validateAndExtractItems(request);
        Map<String, List<OrderItemRequest>> grouped = groupItemsByShop(items);
        String userId = getMyUserId();
        String recipientEmail = resolveCurrentUserEmail();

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
                    .paymentStatus(PaymentStatus.UNPAID)
                    .createdAt(Instant.now())
                    .receiverInfo(receiverInfo)
                    .userId(userId)
                    .recipientEmail(recipientEmail)
                    .shopId(shopId)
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
            java.math.BigDecimal totalAfterItemDiscount = savedItems.stream()
                    .map(i -> i.getFinalPrice() == null ? i.getSubtotal() : i.getFinalPrice())
                    .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add);
            java.math.BigDecimal siteWideEligibleAmount = savedItems.stream()
                    .filter(i -> nvl(i.getDiscountAmount()).signum() <= 0)
                    .map(i -> i.getFinalPrice() == null ? i.getSubtotal() : i.getFinalPrice())
                    .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add);
            OrderPricingResult orderPricing =
                    priceOrderLevel(totalAfterItemDiscount, siteWideEligibleAmount, request.getVoucherCode());

            order.setTotalAmount(totalBeforeDiscount);
            order.setTotalPrice(orderPricing.getFinalPrice());
            order.setItems(savedItems);

            order = orderRepository.save(order);
            try {
                recordVoucherUsageIfNeeded(order, request.getVoucherCode(), orderPricing);
            } catch (Exception exception) {
                order.setStatus(OrderStatus.REJECTED);
                order.setPaymentStatus(PaymentStatus.FAILED);
                orderRepository.save(order);
                if (exception instanceof AppException appException) {
                    throw appException;
                }
                throw new AppException(ErrorCode.DISCOUNT_SERVICE_FAILED);
            }

            OrderEvent fullEvent = OrderEvent.builder()
                    .orderId(order.getOrderId())
                    .items(itemsEntity.stream()
                            .map(i -> new OrderEvent.Item(i.getProductId(), i.getVariantInfo(), i.getQuantity()))
                            .toList())
                    .build();

            outboxEventRepository.save(OutboxEvent.builder()
                    .aggregateType("ORDER")
                    .topic("order-stock-topic")
                    .aggregateId(order.getOrderId())
                    .type("ORDER_CREATED")
                    .payload(objectMapper.writeValueAsString(fullEvent))
                    .sent(false)
                    .createdAt(Instant.now())
                    .build());

            responses.add(orderMapper.toResponse(order));
        }
        return responses;
    }

    public List<OrderResponse> checkoutOrder(OrderRequest request) throws Exception {
        if (request == null) {
            throw new AppException(ErrorCode.INVALID_KEY);
        }
        if (request.getIdempotencyKey() == null || request.getIdempotencyKey().isBlank()) {
            throw new AppException(ErrorCode.CHECKOUT_IDEMPOTENCY_KEY_REQUIRED);
        }
        String checkoutKey = request.getIdempotencyKey().trim();
        if (checkoutKey.length() > 100) {
            throw new AppException(ErrorCode.CHECKOUT_IDEMPOTENCY_KEY_REQUIRED);
        }

        List<OrderItemRequest> items = validateAndExtractItems(request);
        Map<String, List<OrderItemRequest>> grouped = groupItemsByShop(items);
        String userId = getMyUserId();
        Optional<CheckoutSaga> existingSaga = checkoutSagaService.findByCheckoutId(checkoutKey, userId);
        if (existingSaga.isPresent()) {
            CheckoutSaga saga = existingSaga.get();
            if (saga.getState() == CheckoutSagaState.COMPENSATING
                    || saga.getState() == CheckoutSagaState.COMPENSATED
                    || saga.getState() == CheckoutSagaState.FAILED
                    || saga.getState() == CheckoutSagaState.MANUAL_REVIEW) {
                throw new AppException(ErrorCode.CHECKOUT_IDEMPOTENCY_CONFLICT);
            }
            return orderRepository.findAllByUserIdAndCheckoutKeyWithItems(userId, checkoutKey).stream()
                    .map(orderMapper::toResponse)
                    .toList();
        }

        ReceiverInfoRequest receiverRequest = request.getReceiverInfo();
        if (receiverRequest == null) {
            throw new AppException(ErrorCode.ADDRESS_IS_NULL);
        }
        PaymentMethod paymentMethod =
                request.getPaymentMethod() != null ? request.getPaymentMethod() : PaymentMethod.COD;
        List<Order> drafts = buildCheckoutOrderDrafts(
                grouped,
                userId,
                resolveCurrentUserEmail(),
                checkoutKey,
                receiverInfoMapper.toReceiverInfo(receiverRequest),
                paymentMethod,
                request.getVoucherCode());

        CheckoutSaga saga = CheckoutSaga.builder()
                .checkoutId(checkoutKey)
                .userId(userId)
                .paymentMethod(paymentMethod)
                .voucherCode(
                        request.getVoucherCode() == null
                                ? null
                                : request.getVoucherCode().trim())
                .returnUrl(request.getReturnUrl())
                .cancelUrl(request.getCancelUrl())
                .ipAddress(request.getIpAddress())
                .stockReserved(false)
                .voucherReserved(false)
                .paymentCreated(false)
                .build();
        return checkoutSagaPersistenceService.start(saga, drafts).stream()
                .map(orderMapper::toResponse)
                .toList();
    }

    private List<Order> buildCheckoutOrderDrafts(
            Map<String, List<OrderItemRequest>> grouped,
            String userId,
            String recipientEmail,
            String checkoutKey,
            ReceiverInfo receiverInfo,
            PaymentMethod paymentMethod,
            String voucherCode) {
        List<Order> drafts = new ArrayList<>();
        for (Map.Entry<String, List<OrderItemRequest>> entry : grouped.entrySet()) {
            String shopId = entry.getKey();
            List<OrderItemRequest> shopItems = entry.getValue();
            Map<String, PromotionPricingResponse.ItemPricing> quotedPricingByVariantAndQuantity =
                    quotePromotionPricing(shopItems);
            Order order = Order.builder()
                    .status(OrderStatus.PENDING)
                    .paymentStatus(paymentMethod == PaymentMethod.COD ? PaymentStatus.UNPAID : PaymentStatus.PENDING)
                    .paymentMethod(paymentMethod)
                    .createdAt(Instant.now())
                    .receiverInfo(receiverInfo)
                    .userId(userId)
                    .recipientEmail(recipientEmail)
                    .checkoutKey(checkoutKey)
                    .shopId(shopId)
                    .build();
            List<OrderItem> orderItems = shopItems.stream()
                    .map(item -> {
                        PricedOrderItem priced = priceOrderItem(item, quotedPricingByVariantAndQuantity);
                        OrderItem orderItem = OrderItem.builder()
                                .order(order)
                                .productId(item.getProductId())
                                .variantInfo(item.getVariantId())
                                .quantity(item.getQuantity())
                                .unitPrice(priced.unitPrice())
                                .discountAmount(priced.discountAmount())
                                .finalPrice(priced.finalPrice())
                                .shopId(shopId)
                                .shopName(item.getShopName())
                                .productName(item.getProductName())
                                .productImage(item.getProductImage())
                                .skuCode(item.getSkuCode())
                                .subtotal(priced.subtotal())
                                .build();
                        return orderItem;
                    })
                    .toList();
            order.setItems(orderItems);
            order.setTotalAmount(
                    orderItems.stream().map(item -> nvl(item.getSubtotal())).reduce(BigDecimal.ZERO, BigDecimal::add));
            BigDecimal totalAfterItemDiscount = orderItems.stream()
                    .map(item -> item.getFinalPrice() == null ? item.getSubtotal() : item.getFinalPrice())
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal siteWideEligibleAmount = orderItems.stream()
                    .filter(item -> nvl(item.getDiscountAmount()).signum() <= 0)
                    .map(item -> item.getFinalPrice() == null ? item.getSubtotal() : item.getFinalPrice())
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            OrderPricingResult pricing = priceOrderLevel(totalAfterItemDiscount, siteWideEligibleAmount, voucherCode);
            order.setTotalPrice(pricing.getFinalPrice());
            drafts.add(order);
        }
        return drafts;
    }

    private List<OrderResponse> checkoutOrderLegacy(OrderRequest request) throws Exception {
        if (request == null) {
            throw new AppException(ErrorCode.INVALID_KEY);
        }
        if (request.getIdempotencyKey() == null || request.getIdempotencyKey().isBlank()) {
            throw new AppException(ErrorCode.CHECKOUT_IDEMPOTENCY_KEY_REQUIRED);
        }
        String checkoutKey = request.getIdempotencyKey().trim();
        if (checkoutKey.length() > 100) {
            throw new AppException(ErrorCode.CHECKOUT_IDEMPOTENCY_KEY_REQUIRED);
        }

        List<OrderItemRequest> items = validateAndExtractItems(request);
        Map<String, List<OrderItemRequest>> grouped = groupItemsByShop(items);
        String userId = getMyUserId();
        List<Order> previous = orderRepository.findAllByUserIdAndCheckoutKeyWithItems(userId, checkoutKey);
        if (!previous.isEmpty()) {
            boolean completeBatch = previous.size() == grouped.size()
                    && previous.stream()
                            .allMatch(order -> order.getStatus() != OrderStatus.REJECTED
                                    && order.getStatus() != OrderStatus.CANCELLED);
            if (!completeBatch) {
                throw new AppException(ErrorCode.CHECKOUT_IDEMPOTENCY_CONFLICT);
            }
            return previous.stream().map(orderMapper::toResponse).toList();
        }
        String recipientEmail = resolveCurrentUserEmail();
        ReceiverInfoRequest receiverRequest = request.getReceiverInfo();

        if (receiverRequest == null) {
            throw new AppException(ErrorCode.ADDRESS_IS_NULL);
        }

        PaymentMethod paymentMethod =
                request.getPaymentMethod() != null ? request.getPaymentMethod() : PaymentMethod.COD;
        ReceiverInfo receiverInfo = receiverInfoMapper.toReceiverInfo(receiverRequest);
        List<OrderResponse> responses = new ArrayList<>();
        List<String> checkoutOrderIds = new ArrayList<>();
        List<Order> codOrdersToConfirm = new ArrayList<>();

        for (Map.Entry<String, List<OrderItemRequest>> entry : grouped.entrySet()) {
            String shopId = entry.getKey();
            List<OrderItemRequest> shopItems = entry.getValue();
            Order order = Order.builder()
                    .status(OrderStatus.PENDING)
                    .paymentStatus(paymentMethod == PaymentMethod.COD ? PaymentStatus.UNPAID : PaymentStatus.PENDING)
                    .paymentMethod(paymentMethod)
                    .createdAt(Instant.now())
                    .receiverInfo(receiverInfo)
                    .userId(userId)
                    .recipientEmail(recipientEmail)
                    .checkoutKey(checkoutKey)
                    .shopId(shopId)
                    .build();

            Map<String, PromotionPricingResponse.ItemPricing> quotedPricingByVariantAndQuantity =
                    quotePromotionPricing(shopItems);
            Order finalOrder = order;
            List<OrderItem> itemsEntity = shopItems.stream()
                    .map(ir -> {
                        PricedOrderItem pricedItem = priceOrderItem(ir, quotedPricingByVariantAndQuantity);
                        OrderItem.OrderItemBuilder builder = OrderItem.builder()
                                .order(finalOrder)
                                .productId(ir.getProductId())
                                .variantInfo(ir.getVariantId())
                                .quantity(ir.getQuantity())
                                .unitPrice(pricedItem.unitPrice())
                                .discountAmount(pricedItem.discountAmount())
                                .finalPrice(pricedItem.finalPrice())
                                .shopId(shopId)
                                .shopName(ir.getShopName());

                        if (ir.getProductName() != null) {
                            builder.productName(ir.getProductName());
                        }
                        if (ir.getProductImage() != null) {
                            builder.productImage(ir.getProductImage());
                        }
                        if (ir.getSkuCode() != null) {
                            builder.skuCode(ir.getSkuCode());
                        }

                        OrderItem orderItem = builder.build();
                        orderItem.setSubtotal(pricedItem.subtotal());
                        return orderItem;
                    })
                    .collect(Collectors.toList());

            order.setItems(itemsEntity);
            order.setTotalAmount(itemsEntity.stream()
                    .map(item -> item.getSubtotal() == null ? BigDecimal.ZERO : item.getSubtotal())
                    .reduce(BigDecimal.ZERO, BigDecimal::add));
            BigDecimal totalAfterItemDiscount = itemsEntity.stream()
                    .map(item -> item.getFinalPrice() == null ? item.getSubtotal() : item.getFinalPrice())
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal siteWideEligibleAmount = itemsEntity.stream()
                    .filter(item -> nvl(item.getDiscountAmount()).signum() <= 0)
                    .map(item -> item.getFinalPrice() == null ? item.getSubtotal() : item.getFinalPrice())
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            OrderPricingResult orderPricing =
                    priceOrderLevel(totalAfterItemDiscount, siteWideEligibleAmount, request.getVoucherCode());
            order.setTotalPrice(orderPricing.getFinalPrice());
            order = orderRepository.save(order);
            List<OrderItem> savedItems = order.getItems();
            checkoutOrderIds.add(order.getOrderId());
            try {
                recordVoucherUsageIfNeeded(order, request.getVoucherCode(), orderPricing);
            } catch (Exception exception) {
                checkoutCompensationService.enqueueForCheckout(checkoutOrderIds);
                if (exception instanceof AppException appException) {
                    throw appException;
                }
                throw new AppException(ErrorCode.DISCOUNT_SERVICE_FAILED);
            }

            try {
                reserveStockOrThrow(order.getOrderId(), savedItems);
            } catch (Exception exception) {
                checkoutCompensationService.enqueueForCheckout(checkoutOrderIds);
                if (exception instanceof AppException appException) {
                    throw appException;
                }
                throw new AppException(ErrorCode.CHECKOUT_STOCK_NOT_ENOUGH);
            }

            try {
                var paymentApiResponse = paymentClient.createPayment(CreatePaymentRequest.builder()
                        .orderId(order.getOrderId())
                        .userId(order.getUserId())
                        .paymentMethod(paymentMethod)
                        .amount(order.getTotalPrice())
                        .description("Order checkout " + order.getOrderId())
                        .returnUrl(request.getReturnUrl())
                        .cancelUrl(request.getCancelUrl())
                        .ipAddress(request.getIpAddress())
                        .build());

                if (paymentApiResponse == null
                        || paymentApiResponse.getCode() != 1000
                        || paymentApiResponse.getResult() == null) {
                    throw new AppException(ErrorCode.CHECKOUT_PAYMENT_FAILED);
                }

                PaymentCheckoutResponse paymentCheckoutResponse = paymentApiResponse.getResult();

                if (paymentCheckoutResponse == null || paymentCheckoutResponse.getPayment() == null) {
                    throw new AppException(ErrorCode.CHECKOUT_PAYMENT_FAILED);
                }

                PaymentResponse paymentResponse = paymentCheckoutResponse.getPayment();
                String paymentUrl = paymentCheckoutResponse.getRedirectUrl();
                if (paymentUrl == null || paymentUrl.isBlank()) {
                    paymentUrl = paymentResponse.getPaymentUrl();
                }
                order.setPaymentId(paymentResponse.getPaymentId());
                order.setPaymentUrl(paymentUrl);
                order.setPaymentMethod(paymentResponse.getPaymentMethod());
                order.setPaymentStatus(paymentResponse.getPaymentStatus());
                order.setPaymentCompletedAt(paymentResponse.getPaidAt());
                order.setPaymentTransactionId(paymentResponse.getGatewayTransactionId());

                order = orderRepository.save(order);
            } catch (Exception exception) {
                checkoutCompensationService.enqueueForCheckout(checkoutOrderIds);
                if (exception instanceof AppException appException) {
                    throw appException;
                }
                throw new AppException(ErrorCode.CHECKOUT_PAYMENT_FAILED);
            }

            if (paymentMethod == PaymentMethod.COD) {
                codOrdersToConfirm.add(order);
            } else {
                responses.add(orderMapper.toResponse(order));
            }
        }

        try {
            codOrdersToConfirm.forEach(order -> order.setStatus(OrderStatus.CONFIRMED));
            for (Order confirmedOrder : orderLifecycleService.saveConfirmedOrders(codOrdersToConfirm)) {
                responses.add(orderMapper.toResponse(confirmedOrder));
            }
        } catch (Exception exception) {
            checkoutCompensationService.enqueueForCheckout(checkoutOrderIds);
            throw new AppException(ErrorCode.CHECKOUT_PAYMENT_FAILED);
        }

        return responses;
    }

    @Transactional
    public Optional<OrderResponse> updateOrder(String id, OrderRequest request) {
        Optional<Order> existing = orderRepository.findByOrderIdAndUserIdWithItems(id, getMyUserId());
        if (existing.isEmpty()) return Optional.empty();

        Order order = existing.get();
        if (order.getStatus() != OrderStatus.PENDING && order.getStatus() != OrderStatus.CREATED) {
            throw new AppException(ErrorCode.ORDER_UPDATE_NOT_ALLOWED);
        }
        if (request == null || request.getReceiverInfo() == null) {
            throw new AppException(ErrorCode.ADDRESS_IS_NULL);
        }
        order.setReceiverInfo(receiverInfoMapper.toReceiverInfo(request.getReceiverInfo()));
        order = orderRepository.save(order);
        return Optional.of(orderMapper.toResponse(order));
    }

    public PageResponse<SellerOrderSummaryResponse> getSellerOrders(Integer page, Integer size) {
        return getSellerOrderPage(getMyShopId(), null, normalizePage(page), normalizeSize(size));
    }

    public PageResponse<SellerOrderSummaryResponse> getSellerOrdersByStatus(String status, Integer page, Integer size) {
        OrderStatus orderStatus = parseStatus(status);
        return getSellerOrderPage(getMyShopId(), orderStatus, normalizePage(page), normalizeSize(size));
    }

    public OrderResponse getSellerOrderDetail(String orderId) {
        Order order = orderRepository
                .findByOrderIdAndShopIdWithItems(orderId, getMyShopId())
                .orElseThrow(() -> new AppException(ErrorCode.SELLER_ORDER_ACCESS_DENIED));
        return toOrderResponse(order);
    }

    public PageResponse<AdminOrderSummaryResponse> getAdminOrders(String status, Integer page, Integer size) {
        int safePage = normalizePage(page);
        int safeSize = normalizeSize(size);
        Pageable pageable =
                PageRequest.of(safePage - 1, safeSize, Sort.by("createdAt").descending());

        var pageData = (status == null || status.isBlank())
                ? orderRepository.findAll(pageable)
                : orderRepository.findByStatus(parseStatus(status), pageable);

        List<AdminOrderSummaryResponse> data =
                pageData.getContent().stream().map(this::toAdminSummaryResponse).toList();

        return PageResponse.<AdminOrderSummaryResponse>builder()
                .currentPage(safePage)
                .pageSize(pageData.getSize())
                .totalPages(pageData.getTotalPages())
                .totalElements(pageData.getTotalElements())
                .data(data)
                .build();
    }

    public OrderResponse getAdminOrderDetail(String orderId) {
        Order order = orderRepository
                .findByOrderIdWithItems(orderId)
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_EXISTED));
        return toOrderResponse(order);
    }

    public AdminDashboardResponse getAdminDashboard() {
        long totalUsers = 0L;
        try {
            var response = identityClient.getAdminUsers(null, null, null, 1, 1);
            if (response != null && response.getResult() != null) {
                totalUsers = response.getResult().getTotalElements();
            }
        } catch (Exception exception) {
            log.warn("Unable to load admin user count", exception);
        }

        long totalOrders = orderRepository.count();
        java.math.BigDecimal revenue = orderRepository.sumRevenueFromCompletedOrders();
        long refundCount = orderRepository.countByRefundCompletedTrue();
        List<TopSellingProductResponse> topSellingProducts =
                orderItemRepository.findTopSellingProducts(PageRequest.of(0, 5));

        return AdminDashboardResponse.builder()
                .totalUsers(totalUsers)
                .totalOrders(totalOrders)
                .revenue(revenue == null ? java.math.BigDecimal.ZERO : revenue)
                .refundCount(refundCount)
                .topSellingProducts(topSellingProducts)
                .build();
    }

    public DashboardAnalyticsResponse getAdminDashboardAnalytics(LocalDate from, LocalDate to) {
        DateRange range = resolveDateRange(from, to);
        List<Order> orders = orderRepository.findAllWithItemsByCreatedAtBetween(range.from(), range.toExclusive());

        return buildAnalyticsResponse(orders, null, range);
    }

    public DashboardAnalyticsResponse getSellerDashboardAnalytics(LocalDate from, LocalDate to) {
        String shopId = getMyShopId();
        DateRange range = resolveDateRange(from, to);
        List<String> orderIds =
                orderRepository.findOrderIdsByShopIdAndCreatedAtBetween(shopId, range.from(), range.toExclusive());
        List<Order> orders = orderIds.isEmpty() ? List.of() : orderRepository.findAllByOrderIdInWithItems(orderIds);

        return buildAnalyticsResponse(orders, shopId, range);
    }

    @Transactional
    public OrderResponse updateAdminOrderStatus(String orderId, OrderAdminStatusUpdateRequest request) {
        if (request == null
                || request.getStatus() == null
                || request.getStatus().isBlank()) {
            throw new AppException(ErrorCode.INVALID_ORDER_STATUS);
        }

        Order order = orderRepository
                .findByOrderIdWithItems(orderId)
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_EXISTED));

        OrderStatus nextStatus = parseStatus(request.getStatus());
        validateAdminStatusTransition(order.getStatus(), nextStatus);
        order.setStatus(nextStatus);

        if (nextStatus == OrderStatus.COMPLETED && order.getCompletedAt() == null) {
            order.setCompletedAt(Instant.now());
        }
        if (nextStatus == OrderStatus.CANCELLED && order.getCompletedAt() == null) {
            order.setCompletedAt(null);
        }
        if (nextStatus == OrderStatus.REFUNDED) {
            order.setRefundedAt(Instant.now());
            order.setRefundCompleted(Boolean.TRUE.equals(request.getRefundCompleted()));
            order.setPaymentStatus(PaymentStatus.REFUNDED);
        } else if (request.getRefundCompleted() != null) {
            order.setRefundCompleted(request.getRefundCompleted());
        }

        order = orderRepository.save(order);
        enqueueLifecycleIfNeeded(order, nextStatus);
        if (nextStatus == OrderStatus.CANCELLED || nextStatus == OrderStatus.REJECTED) {
            checkoutCompensationService.enqueueForCheckout(List.of(orderId));
        }
        return toOrderResponse(order);
    }

    @Transactional
    public OrderResponse updateSellerOrderStatus(String orderId, String status) {
        Order order = orderRepository
                .findByOrderIdAndShopIdWithItems(orderId, getMyShopId())
                .orElseThrow(() -> new AppException(ErrorCode.SELLER_ORDER_ACCESS_DENIED));

        OrderStatus nextStatus = parseStatus(status);
        validateSellerStatusTransition(order.getStatus(), nextStatus);
        if (nextStatus == OrderStatus.COMPLETED && order.getCompletedAt() == null) {
            order.setCompletedAt(Instant.now());
        }
        if (nextStatus == OrderStatus.REFUNDED) {
            order.setRefundedAt(Instant.now());
            order.setRefundCompleted(true);
            order.setPaymentStatus(PaymentStatus.REFUNDED);
        }
        order.setStatus(nextStatus);
        order = orderRepository.save(order);
        enqueueLifecycleIfNeeded(order, nextStatus);
        if (nextStatus == OrderStatus.CANCELLED || nextStatus == OrderStatus.REJECTED) {
            checkoutCompensationService.enqueueForCheckout(List.of(orderId));
        }
        return toOrderResponse(order);
    }

    @Transactional
    public void markOrderDelivered(String orderId, Instant deliveredAt) {
        Order order =
                orderRepository.findById(orderId).orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_EXISTED));
        if (order.getStatus() == OrderStatus.COMPLETED) {
            return;
        }
        if (order.getStatus() != OrderStatus.SHIPPING) {
            throw new AppException(ErrorCode.INVALID_ORDER_STATUS_TRANSITION);
        }
        completeOrder(order, deliveredAt);
    }

    @Transactional
    public OrderResponse confirmDeliveredByBuyer(String orderId) {
        String userId = getMyUserId();
        Order order = orderRepository
                .findByOrderIdAndUserIdWithItems(orderId, userId)
                .orElseThrow(() -> new AppException(ErrorCode.NO_ORDER_ACCESS));

        if (order.getStatus() != OrderStatus.SHIPPING) {
            throw new AppException(ErrorCode.ORDER_NOT_SHIPPING);
        }

        if (order.getPaymentMethod() == PaymentMethod.COD && order.getPaymentStatus() != PaymentStatus.PAID) {
            if (order.getPaymentId() != null) {
                var paymentApiResponse = paymentClient.collectCodPayment(order.getPaymentId());
                PaymentResponse paymentResponse = paymentApiResponse != null ? paymentApiResponse.getResult() : null;
                if (paymentResponse != null) {
                    order.setPaymentStatus(paymentResponse.getPaymentStatus());
                    order.setPaymentCompletedAt(paymentResponse.getPaidAt());
                    order.setPaymentTransactionId(paymentResponse.getGatewayTransactionId());
                } else {
                    order.setPaymentStatus(PaymentStatus.PAID);
                    order.setPaymentCompletedAt(Instant.now());
                }
            } else {
                order.setPaymentStatus(PaymentStatus.PAID);
                order.setPaymentCompletedAt(Instant.now());
            }
        }

        completeOrder(order, Instant.now());
        return toOrderResponse(order);
    }

    @Transactional
    public void markOrderRefunded(String orderId, Instant refundedAt) {
        Order order =
                orderRepository.findById(orderId).orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_EXISTED));
        order.setStatus(OrderStatus.REFUNDED);
        order.setRefundedAt(refundedAt != null ? refundedAt : Instant.now());
        order.setRefundCompleted(true);
        order.setPaymentStatus(PaymentStatus.REFUNDED);
        orderRepository.save(order);
        orderLifecycleService.enqueueLifecycle(order, "ORDER_REFUNDED");
    }

    @Transactional
    public void markPaymentCompleted(
            String orderId,
            String paymentId,
            String userId,
            String paymentMethod,
            BigDecimal amount,
            String transactionId,
            Instant completedAt) {
        Order order =
                orderRepository.findById(orderId).orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_EXISTED));

        if (order.getPaymentStatus() == PaymentStatus.REFUNDED) {
            return;
        }

        if (order.getStatus() == OrderStatus.REJECTED
                || order.getStatus() == OrderStatus.CANCELLED
                || order.getStatus() == OrderStatus.REFUNDED) {
            return;
        }

        if (!Objects.equals(order.getUserId(), userId)
                || !Objects.equals(order.getPaymentId(), paymentId)
                || amount == null
                || order.getTotalPrice() == null
                || order.getTotalPrice().compareTo(amount) != 0) {
            throw new AppException(ErrorCode.PAYMENT_EVENT_MISMATCH);
        }

        if (paymentMethod != null) {
            try {
                PaymentMethod eventMethod = PaymentMethod.valueOf(paymentMethod.toUpperCase(Locale.ROOT));
                if (order.getPaymentMethod() != eventMethod) {
                    throw new AppException(ErrorCode.PAYMENT_EVENT_MISMATCH);
                }
            } catch (IllegalArgumentException exception) {
                throw new AppException(ErrorCode.PAYMENT_EVENT_MISMATCH);
            }
        }

        order.setPaymentStatus(PaymentStatus.PAID);
        order.setPaymentCompletedAt(completedAt != null ? completedAt : Instant.now());
        order.setPaymentTransactionId(transactionId);
        boolean becameConfirmed = order.getStatus() == OrderStatus.PENDING || order.getStatus() == OrderStatus.CREATED;
        if (becameConfirmed) {
            order.setStatus(OrderStatus.CONFIRMED);
        }
        if (becameConfirmed) {
            orderLifecycleService.saveConfirmedOrder(order);
        } else {
            orderRepository.save(order);
        }
        checkoutSagaService.markPaymentCompleted(orderId);
    }

    @Transactional
    public void markPaymentFailed(
            String orderId,
            String paymentId,
            String userId,
            String paymentMethod,
            BigDecimal amount,
            String reason,
            Instant failedAt) {
        Order order = orderRepository
                .findByOrderIdWithItems(orderId)
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_EXISTED));

        if (order.getStatus() == OrderStatus.COMPLETED
                || order.getStatus() == OrderStatus.SHIPPING
                || order.getStatus() == OrderStatus.REJECTED
                || order.getStatus() == OrderStatus.CANCELLED) {
            return;
        }

        if (order.getPaymentStatus() == PaymentStatus.PAID) {
            return;
        }

        if (!Objects.equals(order.getUserId(), userId)
                || !Objects.equals(order.getPaymentId(), paymentId)
                || amount == null
                || order.getTotalPrice() == null
                || order.getTotalPrice().compareTo(amount) != 0) {
            throw new AppException(ErrorCode.PAYMENT_EVENT_MISMATCH);
        }

        if (paymentMethod != null) {
            try {
                if (order.getPaymentMethod() != PaymentMethod.valueOf(paymentMethod.toUpperCase(Locale.ROOT))) {
                    throw new AppException(ErrorCode.PAYMENT_EVENT_MISMATCH);
                }
            } catch (IllegalArgumentException exception) {
                throw new AppException(ErrorCode.PAYMENT_EVENT_MISMATCH);
            }
        }

        order.setPaymentStatus(PaymentStatus.FAILED);
        order.setPaymentTransactionId(null);
        order.setStatus(OrderStatus.REJECTED);
        orderRepository.save(order);
        orderLifecycleService.enqueueLifecycle(order, "ORDER_REJECTED");
        Optional<String> sagaId = checkoutSagaService.failForOrder(orderId, "PAYMENT_FAILED", reason);
        if (sagaId.isPresent()) {
            checkoutCompensationService.enqueueForSaga(sagaId.get());
        } else {
            checkoutCompensationService.enqueueForCheckout(List.of(orderId));
        }
    }

    @Transactional
    public void deleteSellerOrder(String orderId) {
        Order order = orderRepository
                .findByOrderIdAndShopIdWithItems(orderId, getMyShopId())
                .orElseThrow(() -> new AppException(ErrorCode.SELLER_ORDER_ACCESS_DENIED));
        if (order.getStatus() != OrderStatus.COMPLETED
                && order.getStatus() != OrderStatus.CANCELLED
                && order.getStatus() != OrderStatus.REJECTED
                && order.getStatus() != OrderStatus.REFUNDED) {
            throw new AppException(ErrorCode.ORDER_ARCHIVE_NOT_ALLOWED);
        }
        order.setSellerArchived(true);
        orderRepository.save(order);
    }

    private String getMyUserId() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication.getName();
    }

    private String resolveCurrentUserEmail() {
        try {
            var response = identityClient.getMyInfo();
            UserResponse user = response != null ? response.getResult() : null;
            if (user != null && user.getEmail() != null && !user.getEmail().isBlank()) {
                return user.getEmail().trim();
            }
        } catch (Exception exception) {
            log.warn("Unable to resolve recipient email for order lifecycle notification", exception);
        }
        return null;
    }

    private String getMyShopId() {
        var response = vendorClient.getMyShop();
        ShopResponse shop = response != null ? response.getResult() : null;
        if (shop == null || shop.getShopId() == null || shop.getShopId().isBlank()) {
            throw new AppException(ErrorCode.SHOP_NOT_FOUND);
        }
        return shop.getShopId();
    }

    private DashboardAnalyticsResponse buildAnalyticsResponse(List<Order> orders, String shopId, DateRange range) {
        Map<LocalDate, DashboardTimeSeriesAccumulator> series = new LinkedHashMap<>();
        for (LocalDate date = range.fromDate(); !date.isAfter(range.toDate()); date = date.plusDays(1)) {
            series.put(date, new DashboardTimeSeriesAccumulator());
        }

        Map<OrderStatus, Long> statusCounts = new EnumMap<>(OrderStatus.class);
        Map<String, TopProductAccumulator> topProducts = new HashMap<>();

        long completedOrders = 0L;
        long cancelledOrders = 0L;
        BigDecimal revenue = BigDecimal.ZERO;

        for (Order order : orders) {
            OrderStatus status = order.getStatus();
            if (status != null) {
                statusCounts.merge(status, 1L, Long::sum);
            }

            if (status == OrderStatus.COMPLETED) {
                completedOrders++;
            }
            if (status == OrderStatus.CANCELLED || status == OrderStatus.REJECTED || status == OrderStatus.REFUNDED) {
                cancelledOrders++;
            }

            LocalDate date = toLocalDate(order.getCreatedAt());
            DashboardTimeSeriesAccumulator point = series.get(date);
            if (point != null) {
                point.orders++;
            }

            if (status != OrderStatus.COMPLETED) {
                continue;
            }

            BigDecimal orderRevenue = calculateOrderRevenue(order, shopId);
            revenue = revenue.add(orderRevenue);
            if (point != null) {
                point.revenue = point.revenue.add(orderRevenue);
            }

            collectTopProducts(order, shopId, topProducts);
        }

        BigDecimal averageOrderValue = completedOrders == 0
                ? BigDecimal.ZERO
                : revenue.divide(BigDecimal.valueOf(completedOrders), 2, java.math.RoundingMode.HALF_UP);

        List<DashboardTimeSeriesPointResponse> revenueSeries = series.entrySet().stream()
                .map(entry -> DashboardTimeSeriesPointResponse.builder()
                        .date(entry.getKey())
                        .orders(entry.getValue().orders)
                        .revenue(entry.getValue().revenue)
                        .build())
                .toList();

        List<DashboardStatusBreakdownResponse> statusBreakdown = Arrays.stream(OrderStatus.values())
                .map(status -> DashboardStatusBreakdownResponse.builder()
                        .status(status.name())
                        .count(statusCounts.getOrDefault(status, 0L))
                        .build())
                .toList();

        List<TopSellingProductResponse> topSellingProducts = topProducts.values().stream()
                .sorted(Comparator.comparing(TopProductAccumulator::soldQuantity)
                        .reversed())
                .limit(5)
                .map(TopProductAccumulator::toResponse)
                .toList();

        return DashboardAnalyticsResponse.builder()
                .from(range.from())
                .to(range.toExclusive())
                .totalOrders(orders.size())
                .completedOrders(completedOrders)
                .cancelledOrders(cancelledOrders)
                .revenue(revenue)
                .averageOrderValue(averageOrderValue)
                .revenueSeries(revenueSeries)
                .statusBreakdown(statusBreakdown)
                .topSellingProducts(topSellingProducts)
                .build();
    }

    private BigDecimal calculateOrderRevenue(Order order, String shopId) {
        if (shopId == null) {
            return safe(order.getTotalPrice());
        }

        return order.getItems() == null
                ? BigDecimal.ZERO
                : order.getItems().stream()
                        .filter(item -> shopId.equals(item.getShopId()))
                        .map(this::resolveItemRevenue)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private void collectTopProducts(Order order, String shopId, Map<String, TopProductAccumulator> topProducts) {
        if (order.getItems() == null) {
            return;
        }

        order.getItems().stream()
                .filter(item -> shopId == null || shopId.equals(item.getShopId()))
                .forEach(item -> {
                    TopProductAccumulator accumulator = topProducts.computeIfAbsent(
                            item.getProductId(),
                            productId -> new TopProductAccumulator(
                                    item.getProductId(), item.getProductName(), item.getProductImage()));
                    accumulator.add(item.getQuantity(), resolveItemRevenue(item));
                });
    }

    private BigDecimal resolveItemRevenue(OrderItem item) {
        if (item == null) {
            return BigDecimal.ZERO;
        }
        if (item.getFinalPrice() != null) {
            return item.getFinalPrice();
        }
        if (item.getSubtotal() != null) {
            return item.getSubtotal();
        }
        if (item.getUnitPrice() != null && item.getQuantity() != null) {
            return item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity()));
        }
        return BigDecimal.ZERO;
    }

    private DateRange resolveDateRange(LocalDate from, LocalDate to) {
        LocalDate endDate = to == null ? LocalDate.now(ZoneOffset.UTC) : to;
        LocalDate startDate = from == null ? endDate.minusDays(29) : from;
        if (startDate.isAfter(endDate)) {
            LocalDate temp = startDate;
            startDate = endDate;
            endDate = temp;
        }

        return new DateRange(
                startDate,
                endDate,
                startDate.atStartOfDay().toInstant(ZoneOffset.UTC),
                endDate.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC));
    }

    private LocalDate toLocalDate(Instant instant) {
        return instant == null ? LocalDate.now(ZoneOffset.UTC) : LocalDate.ofInstant(instant, ZoneOffset.UTC);
    }

    private BigDecimal safe(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private record DateRange(LocalDate fromDate, LocalDate toDate, Instant from, Instant toExclusive) {}

    private static class DashboardTimeSeriesAccumulator {
        long orders;
        BigDecimal revenue = BigDecimal.ZERO;
    }

    private static class TopProductAccumulator {
        private final String productId;
        private final String productName;
        private final String productImage;
        private long soldQuantity;
        private BigDecimal revenue = BigDecimal.ZERO;

        private TopProductAccumulator(String productId, String productName, String productImage) {
            this.productId = productId;
            this.productName = productName;
            this.productImage = productImage;
        }

        private void add(Integer quantity, BigDecimal itemRevenue) {
            this.soldQuantity += quantity == null ? 0 : quantity;
            this.revenue = this.revenue.add(itemRevenue == null ? BigDecimal.ZERO : itemRevenue);
        }

        private Long soldQuantity() {
            return soldQuantity;
        }

        private TopSellingProductResponse toResponse() {
            return TopSellingProductResponse.builder()
                    .productId(productId)
                    .productName(productName)
                    .productImage(productImage)
                    .soldQuantity(soldQuantity)
                    .revenue(revenue)
                    .build();
        }
    }

    private int normalizePage(Integer page) {
        if (page == null || page < 1) return DEFAULT_PAGE;
        return page;
    }

    private int normalizeSize(Integer size) {
        if (size == null || size < 1) return DEFAULT_SIZE;
        return Math.min(size, 100);
    }

    private PageResponse<SellerOrderSummaryResponse> getSellerOrderPage(
            String shopId, OrderStatus status, int page, int size) {
        Pageable pageable = PageRequest.of(page - 1, size, Sort.by("createdAt").descending());

        var pageData = status == null
                ? orderRepository.findOrderIdsByShopId(shopId, pageable)
                : orderRepository.findOrderIdsByShopIdAndStatus(shopId, status, pageable);

        List<String> orderIds = pageData.getContent();
        List<SellerOrderSummaryResponse> data = orderIds.isEmpty()
                ? List.of()
                : orderRepository.findAllByOrderIdInWithItems(orderIds).stream()
                        .map(this::toSellerSummaryResponse)
                        .toList();

        return PageResponse.<SellerOrderSummaryResponse>builder()
                .currentPage(page)
                .pageSize(pageData.getSize())
                .totalPages(pageData.getTotalPages())
                .totalElements(pageData.getTotalElements())
                .data(data)
                .build();
    }

    private PromotionPricingRequest.Item toPromotionPricingItem(OrderItemRequest request) {
        BigDecimal price = productPriceMirrorRepository.findPriceByVariantId(request.getVariantId());
        if (price == null) {
            throw new AppException(ErrorCode.PRICE_NOT_FOUND);
        }

        return promotionPricingMapper.toRequestItem(request, price);
    }

    private List<OrderItemRequest> validateAndExtractItems(OrderRequest request) {
        if (request == null) {
            throw new AppException(ErrorCode.INVALID_KEY);
        }
        List<OrderItemRequest> items = request.getItems() != null ? request.getItems() : Collections.emptyList();
        if (items.isEmpty()) {
            throw new AppException(ErrorCode.ORDER_ITEMS_EMPTY);
        }
        Map<String, OrderItemRequest> requestedByVariant = new LinkedHashMap<>();
        Map<String, Integer> quantities = new LinkedHashMap<>();
        for (OrderItemRequest item : items) {
            if (item == null
                    || item.getVariantId() == null
                    || item.getVariantId().isBlank()
                    || item.getQuantity() == null
                    || item.getQuantity() <= 0) {
                throw new AppException(ErrorCode.ORDER_ITEM_INVALID);
            }
            requestedByVariant.putIfAbsent(item.getVariantId(), item);
            try {
                quantities.merge(item.getVariantId(), item.getQuantity(), Math::addExact);
            } catch (ArithmeticException exception) {
                throw new AppException(ErrorCode.ORDER_ITEM_INVALID);
            }
        }

        var response = productClient.getCheckoutDetails(CheckoutVariantDetailsRequest.builder()
                .variantIds(new ArrayList<>(requestedByVariant.keySet()))
                .build());
        if (response == null || response.getCode() != 1000 || response.getResult() == null) {
            throw new AppException(ErrorCode.PRODUCT_DATA_UNAVAILABLE);
        }
        Map<String, CheckoutVariantDetailsResponse> canonicalByVariant = response.getResult().stream()
                .collect(Collectors.toMap(CheckoutVariantDetailsResponse::getVariantId, detail -> detail));
        if (canonicalByVariant.size() != requestedByVariant.size()) {
            throw new AppException(ErrorCode.PRODUCT_DATA_UNAVAILABLE);
        }

        List<OrderItemRequest> canonicalItems = new ArrayList<>();
        for (Map.Entry<String, OrderItemRequest> entry : requestedByVariant.entrySet()) {
            CheckoutVariantDetailsResponse detail = canonicalByVariant.get(entry.getKey());
            if (detail == null
                    || !Boolean.TRUE.equals(detail.getActive())
                    || detail.getProductId() == null
                    || detail.getShopId() == null
                    || detail.getPrice() == null
                    || detail.getPrice().signum() < 0) {
                throw new AppException(ErrorCode.PRODUCT_DATA_UNAVAILABLE);
            }
            synchronizeAuthoritativePrice(detail);
            OrderItemRequest supplied = entry.getValue();
            if (supplied.getProductId() != null && !supplied.getProductId().equals(detail.getProductId())) {
                throw new AppException(ErrorCode.ORDER_ITEM_INVALID);
            }
            canonicalItems.add(OrderItemRequest.builder()
                    .variantId(detail.getVariantId())
                    .productId(detail.getProductId())
                    .shopId(detail.getShopId())
                    .shopName(supplied.getShopName())
                    .productName(detail.getProductName())
                    .productImage(detail.getProductImage())
                    .skuCode(detail.getSkuCode())
                    .quantity(quantities.get(entry.getKey()))
                    .build());
        }
        return canonicalItems;
    }

    private void synchronizeAuthoritativePrice(CheckoutVariantDetailsResponse detail) {
        ProductPriceMirror mirror = productPriceMirrorRepository
                .findById(detail.getVariantId())
                .orElseGet(() -> ProductPriceMirror.builder()
                        .variantId(detail.getVariantId())
                        .build());
        if (mirror.getPrice() == null || mirror.getPrice().compareTo(detail.getPrice()) != 0) {
            mirror.setPrice(detail.getPrice());
            mirror.setUpdatedAt(Instant.now());
            productPriceMirrorRepository.save(mirror);
        }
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

    private OrderPreviewGroupResponse previewGroup(
            String shopId, List<OrderItemRequest> shopItems, String voucherCode) {
        Map<String, PromotionPricingResponse.ItemPricing> quotedPricingByVariantAndQuantity =
                quotePromotionPricing(shopItems);

        List<OrderPreviewItemResponse> items = shopItems.stream()
                .map(item -> toPreviewItem(item, priceOrderItem(item, quotedPricingByVariantAndQuantity)))
                .toList();

        BigDecimal totalAmount =
                items.stream().map(OrderPreviewItemResponse::getSubtotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal itemDiscountAmount = items.stream()
                .map(OrderPreviewItemResponse::getDiscountAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalAfterItemDiscount =
                items.stream().map(OrderPreviewItemResponse::getFinalPrice).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal siteWideEligibleAmount = items.stream()
                .filter(item -> nvl(item.getDiscountAmount()).signum() <= 0)
                .map(OrderPreviewItemResponse::getFinalPrice)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        OrderPricingResult orderPricing = priceOrderLevel(totalAfterItemDiscount, siteWideEligibleAmount, voucherCode);
        BigDecimal orderLevelDiscountAmount = orderPricing.getTotalDiscountAmount();
        BigDecimal totalDiscount = itemDiscountAmount.add(orderLevelDiscountAmount);
        BigDecimal totalPrice = orderPricing.getFinalPrice();

        return OrderPreviewGroupResponse.builder()
                .shopId(shopId)
                .shopName(shopItems.isEmpty() ? null : shopItems.getFirst().getShopName())
                .totalAmount(totalAmount)
                .totalDiscount(totalDiscount)
                .itemDiscountAmount(itemDiscountAmount)
                .orderLevelDiscountAmount(orderLevelDiscountAmount)
                .siteWideDiscountAmount(orderPricing.getSiteWideDiscountAmount())
                .voucherDiscountAmount(orderPricing.getVoucherDiscountAmount())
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

    private void validateSellerStatusTransition(OrderStatus currentStatus, OrderStatus nextStatus) {
        if (currentStatus == null || nextStatus == null) {
            throw new AppException(ErrorCode.INVALID_ORDER_STATUS_TRANSITION);
        }

        if (currentStatus == nextStatus) {
            return;
        }

        Set<OrderStatus> allowed =
                switch (currentStatus) {
                    case PENDING, CREATED -> EnumSet.of(
                            OrderStatus.CONFIRMED, OrderStatus.CANCELLED, OrderStatus.REJECTED);
                    case CONFIRMED -> EnumSet.of(OrderStatus.PROCESSING, OrderStatus.CANCELLED);
                    case PROCESSING -> EnumSet.of(OrderStatus.SHIPPING, OrderStatus.CANCELLED);
                    case SHIPPING -> EnumSet.of(OrderStatus.REFUNDED);
                    case COMPLETED -> EnumSet.of(OrderStatus.REFUNDED);
                    case CANCELLED, REFUNDED, REJECTED -> EnumSet.noneOf(OrderStatus.class);
                };

        if (!allowed.contains(nextStatus)) {
            throw new AppException(ErrorCode.INVALID_ORDER_STATUS_TRANSITION);
        }
    }

    private void validateAdminStatusTransition(OrderStatus currentStatus, OrderStatus nextStatus) {
        if (currentStatus == null || nextStatus == null) {
            throw new AppException(ErrorCode.INVALID_ORDER_STATUS_TRANSITION);
        }
        if (currentStatus == nextStatus) {
            return;
        }
        Set<OrderStatus> allowed =
                switch (currentStatus) {
                    case PENDING, CREATED -> EnumSet.of(
                            OrderStatus.CONFIRMED, OrderStatus.CANCELLED, OrderStatus.REJECTED);
                    case CONFIRMED -> EnumSet.of(OrderStatus.PROCESSING, OrderStatus.CANCELLED, OrderStatus.REJECTED);
                    case PROCESSING -> EnumSet.of(OrderStatus.SHIPPING, OrderStatus.CANCELLED);
                    case SHIPPING -> EnumSet.of(OrderStatus.COMPLETED, OrderStatus.REFUNDED);
                    case COMPLETED -> EnumSet.of(OrderStatus.REFUNDED);
                    case CANCELLED, REFUNDED, REJECTED -> EnumSet.noneOf(OrderStatus.class);
                };
        if (!allowed.contains(nextStatus)) {
            throw new AppException(ErrorCode.INVALID_ORDER_STATUS_TRANSITION);
        }
    }

    private void completeOrder(Order order, Instant completedAt) {
        order.setStatus(OrderStatus.COMPLETED);
        order.setCompletedAt(completedAt != null ? completedAt : Instant.now());
        orderRepository.save(order);
        orderLifecycleService.enqueueLifecycle(order, "ORDER_COMPLETED");
    }

    private void enqueueLifecycleIfNeeded(Order order, OrderStatus status) {
        String eventType =
                switch (status) {
                    case CONFIRMED -> "ORDER_CONFIRMED";
                    case PROCESSING -> "ORDER_PROCESSING";
                    case SHIPPING -> "ORDER_SHIPPING";
                    case COMPLETED -> "ORDER_COMPLETED";
                    case CANCELLED -> "ORDER_CANCELLED";
                    case REJECTED -> "ORDER_REJECTED";
                    case REFUNDED -> "ORDER_REFUNDED";
                    default -> null;
                };
        if (eventType != null) {
            orderLifecycleService.enqueueLifecycle(order, eventType);
        }
    }

    private void reserveStockOrThrow(String orderId, List<OrderItem> savedItems) {
        StockReservationRequest request = stockReservationMapper.toRequest(orderId, savedItems);

        log.info(
                "Reserving stock for {} order item(s): {}",
                savedItems.size(),
                savedItems.stream()
                        .map(item -> item.getVariantInfo() + " x" + item.getQuantity())
                        .toList());
        try {
            var response = productClient.reserveStock(request);
            log.info(
                    "Reserve stock response: code={}, result={}",
                    response != null ? response.getCode() : null,
                    response != null ? response.getResult() : null);

            if (response == null
                    || response.getCode() != 1000
                    || response.getResult() == null
                    || !response.getResult()) {
                throw new AppException(ErrorCode.CHECKOUT_STOCK_NOT_ENOUGH);
            }
        } catch (FeignException exception) {
            log.error(
                    "Reserve stock failed with status={}, body={}",
                    exception.status(),
                    exception.contentUTF8(),
                    exception);
            throw new AppException(ErrorCode.CHECKOUT_STOCK_NOT_ENOUGH);
        } catch (Exception exception) {
            log.error("Reserve stock failed unexpectedly", exception);
            throw new AppException(ErrorCode.CHECKOUT_STOCK_NOT_ENOUGH);
        }
    }

    private void recordVoucherUsageIfNeeded(Order order, String voucherCode, OrderPricingResult orderPricing) {
        if (order == null
                || voucherCode == null
                || voucherCode.isBlank()
                || orderPricing == null
                || orderPricing.getVoucherDiscountAmount() == null
                || orderPricing.getVoucherDiscountAmount().signum() <= 0) {
            return;
        }

        var response = promotionClient.recordVoucherUsage(VoucherUsageRequest.builder()
                .orderId(order.getOrderId())
                .userId(order.getUserId())
                .voucherCode(voucherCode.trim())
                .orderAmount(orderPricing.getBasePrice())
                .discountAmount(orderPricing.getTotalDiscountAmount())
                .build());

        if (response == null || response.getCode() != 1000) {
            throw new AppException(ErrorCode.DISCOUNT_SERVICE_FAILED);
        }
    }

    private OrderSummaryResponse toSummaryResponse(Order order) {
        return orderMapper.toSummaryResponse(order);
    }

    private AdminOrderSummaryResponse toAdminSummaryResponse(Order order) {
        return orderMapper.toAdminSummaryResponse(order);
    }

    private SellerOrderSummaryResponse toSellerSummaryResponse(Order order) {
        return orderMapper.toSellerSummaryResponse(order);
    }

    private OrderResponse toOrderResponse(Order order) {
        return orderMapper.toResponse(order);
    }

    private OrderItemSummaryResponse toItemSummaryResponse(OrderItem item) {
        return orderItemMapper.toSummaryResponse(item);
    }

    private record PricedOrderItem(
            BigDecimal unitPrice, BigDecimal subtotal, BigDecimal discountAmount, BigDecimal finalPrice) {}

    private OrderPricingResult priceOrderLevel(
            BigDecimal currentPrice, BigDecimal siteWideEligibleAmount, String voucherCode) {
        return orderPricingEngine.calculate(currentPrice, siteWideEligibleAmount, getMyUserId(), voucherCode);
    }

    private BigDecimal nvl(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }
}
