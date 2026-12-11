package com.xps.product.service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.xps.product.dto.response.CheckoutVariantDetailsResponse;
import com.xps.product.entity.ProductVariant;
import com.xps.product.entity.StockReservationItem;
import com.xps.product.entity.StockReservationStatus;
import com.xps.product.exception.AppException;
import com.xps.product.exception.ErrorCode;
import com.xps.product.kafka.dto.OrderEvent;
import com.xps.product.repository.ProductVariantRepository;
import com.xps.product.repository.StockReservationItemRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class StockReservationService {

    private final ProductVariantRepository variantRepository;
    private final StockReservationItemRepository reservationRepository;

    /**
     * Trả về thông tin chi tiết và giá bán chuẩn từ DB để order-service tính tiền khi checkout.
     */
    @Transactional(readOnly = true)
    public List<CheckoutVariantDetailsResponse> getCheckoutDetails(List<String> variantIds) {
        if (variantIds == null
                || variantIds.isEmpty()
                || variantIds.stream().anyMatch(id -> !StringUtils.hasText(id))) {
            throw new AppException(ErrorCode.STOCK_ITEMS_REQUIRED);
        }
        List<String> uniqueIds = variantIds.stream().distinct().sorted().toList();
        List<ProductVariant> variants = variantRepository.findAllById(uniqueIds);
        if (variants.size() != uniqueIds.size()) {
            throw new AppException(ErrorCode.VARIANT_NOT_FOUND);
        }
        return variants.stream()
                .map(variant -> CheckoutVariantDetailsResponse.builder()
                        .variantId(variant.getVariantId())
                        .productId(variant.getProduct().getProductId())
                        .shopId(variant.getProduct().getShopId())
                        .productName(variant.getProduct().getProductName())
                        .skuCode(variant.getSku())
                        .productImage(variant.getVariantImage())
                        .price(variant.getPrice())
                        .active(Boolean.TRUE.equals(variant.getIsActive()))
                        .build())
                .toList();
    }

    /**
     * Giữ (trừ) tồn kho cho 1 đơn hàng dưới mức cô lập SERIALIZABLE + khóa bi quan (pessimistic lock).
     * Hỗ trợ idempotency qua reservationId (= orderId) để tránh trừ kho 2 lần nếu Kafka gửi lại message.
     */
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public void reserve(String reservationId, List<OrderEvent.Item> requestedItems) {
        List<OrderEvent.Item> items = normalize(reservationId, requestedItems);
        Map<String, ProductVariant> lockedVariants = lockVariants(items);

        List<StockReservationItem> existing = reservationRepository.findAllByReservationIdForUpdate(reservationId);
        if (!existing.isEmpty()) {
            assertSameReservation(existing, items);
            if (existing.stream().allMatch(item -> item.getStatus() == StockReservationStatus.RESERVED)) {
                return;
            }
            throw new AppException(ErrorCode.STOCK_RESERVATION_CONFLICT);
        }

        List<StockReservationItem> reservations = new ArrayList<>();
        for (OrderEvent.Item item : items) {
            ProductVariant variant = lockedVariants.get(item.variantId());
            if (StringUtils.hasText(item.productId())
                    && (variant.getProduct() == null
                            || !item.productId().equals(variant.getProduct().getProductId()))) {
                throw new AppException(ErrorCode.PRODUCT_ID_MISMATCH);
            }

            int currentStock = variant.getStockQuantity() == null ? 0 : variant.getStockQuantity();
            if (currentStock < item.quantity()) {
                throw new AppException(ErrorCode.STOCK_NOT_ENOUGH);
            }

            variant.setStockQuantity(currentStock - item.quantity());
            reservations.add(StockReservationItem.builder()
                    .reservationId(reservationId)
                    .variantId(item.variantId())
                    .quantity(item.quantity())
                    .status(StockReservationStatus.RESERVED)
                    .build());
        }

        variantRepository.saveAll(lockedVariants.values());
        reservationRepository.saveAll(reservations);
    }

    /**
     * Hoàn lại tồn kho (bồi hoàn / hủy đơn) cho các bản ghi đang ở trạng thái RESERVED.
     */
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public void release(String reservationId) {
        requireReservationId(reservationId);
        List<StockReservationItem> reservations = reservationRepository.findAllByReservationIdForUpdate(reservationId);
        if (reservations.isEmpty()
                || reservations.stream().allMatch(item -> item.getStatus() == StockReservationStatus.RELEASED)) {
            return;
        }

        List<OrderEvent.Item> items = reservations.stream()
                .map(item -> new OrderEvent.Item(null, item.getVariantId(), item.getQuantity()))
                .toList();
        Map<String, ProductVariant> lockedVariants = lockVariants(items);

        for (StockReservationItem reservation : reservations) {
            if (reservation.getStatus() != StockReservationStatus.RESERVED) {
                throw new AppException(ErrorCode.STOCK_RESERVATION_CONFLICT);
            }
            ProductVariant variant = lockedVariants.get(reservation.getVariantId());
            int currentStock = variant.getStockQuantity() == null ? 0 : variant.getStockQuantity();
            variant.setStockQuantity(Math.addExact(currentStock, reservation.getQuantity()));
            reservation.setStatus(StockReservationStatus.RELEASED);
        }

        variantRepository.saveAll(lockedVariants.values());
        reservationRepository.saveAll(reservations);
    }

    @Scheduled(cron = "${app.retention.stock-reservation-cleanup-cron:0 20 4 * * *}")
    @Transactional
    public void deleteOldReleasedReservations() {
        reservationRepository.deleteByStatusAndUpdatedAtBefore(
                StockReservationStatus.RELEASED, Instant.now().minus(Duration.ofDays(30)));
    }

    private Map<String, ProductVariant> lockVariants(List<OrderEvent.Item> items) {
        Map<String, ProductVariant> variants = new LinkedHashMap<>();
        items.stream()
                .map(OrderEvent.Item::variantId)
                .sorted(Comparator.naturalOrder())
                .forEach(variantId -> variants.put(
                        variantId,
                        variantRepository
                                .findByIdWithLock(variantId)
                                .orElseThrow(() -> new AppException(ErrorCode.VARIANT_NOT_FOUND))));
        return variants;
    }

    private List<OrderEvent.Item> normalize(String reservationId, List<OrderEvent.Item> requestedItems) {
        requireReservationId(reservationId);
        if (requestedItems == null || requestedItems.isEmpty()) {
            throw new AppException(ErrorCode.STOCK_ITEMS_REQUIRED);
        }

        Map<String, OrderEvent.Item> aggregated = new LinkedHashMap<>();
        for (OrderEvent.Item item : requestedItems) {
            if (item == null
                    || !StringUtils.hasText(item.variantId())
                    || item.quantity() == null
                    || item.quantity() <= 0) {
                throw new AppException(ErrorCode.STOCK_QUANTITY_INVALID);
            }
            aggregated.merge(item.variantId(), item, (left, right) -> {
                if (StringUtils.hasText(left.productId())
                        && StringUtils.hasText(right.productId())
                        && !left.productId().equals(right.productId())) {
                    throw new AppException(ErrorCode.PRODUCT_ID_MISMATCH);
                }
                return new OrderEvent.Item(
                        StringUtils.hasText(left.productId()) ? left.productId() : right.productId(),
                        left.variantId(),
                        Math.addExact(left.quantity(), right.quantity()));
            });
        }
        return aggregated.values().stream()
                .sorted(Comparator.comparing(OrderEvent.Item::variantId))
                .toList();
    }

    private void assertSameReservation(List<StockReservationItem> existing, List<OrderEvent.Item> requested) {
        Map<String, Integer> existingQuantities = new LinkedHashMap<>();
        existing.forEach(item -> existingQuantities.put(item.getVariantId(), item.getQuantity()));
        Map<String, Integer> requestedQuantities = new LinkedHashMap<>();
        requested.forEach(item -> requestedQuantities.put(item.variantId(), item.quantity()));
        if (!existingQuantities.equals(requestedQuantities)) {
            throw new AppException(ErrorCode.STOCK_RESERVATION_CONFLICT);
        }
    }

    private void requireReservationId(String reservationId) {
        if (!StringUtils.hasText(reservationId)) {
            throw new AppException(ErrorCode.STOCK_RESERVATION_ID_REQUIRED);
        }
    }
}
