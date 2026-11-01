package com.xps.marketing.service;

import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.marketing.dto.internal.OrderDiscountQuoteResponse;
import com.xps.marketing.dto.request.SiteWideDiscountUpsertRequest;
import com.xps.marketing.dto.response.SiteWideDiscountResponse;
import com.xps.marketing.entity.SiteWideDiscount;
import com.xps.marketing.entity.SiteWideDiscountStatus;
import com.xps.marketing.exception.AppException;
import com.xps.marketing.exception.ErrorCode;
import com.xps.marketing.repository.SiteWideDiscountRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class SiteWideDiscountService {
    SiteWideDiscountRepository repository;

    public List<SiteWideDiscountResponse> list() {
        return repository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    public SiteWideDiscountResponse detail(String discountId) {
        return toResponse(find(discountId));
    }

    public SiteWideDiscountResponse findActiveDiscountForCustomers() {
        return repository.findAllByOrderByCreatedAtDesc().stream()
                .filter(this::isActiveNow)
                .findFirst()
                .map(this::toResponse)
                .orElse(null);
    }

    @Transactional
    public SiteWideDiscountResponse create(SiteWideDiscountUpsertRequest request) {
        validate(request, null);
        SiteWideDiscount discount = new SiteWideDiscount();
        apply(discount, request);
        return toResponse(repository.save(discount));
    }

    @Transactional
    public SiteWideDiscountResponse update(String discountId, SiteWideDiscountUpsertRequest request) {
        SiteWideDiscount discount = find(discountId);
        validate(request, discountId);
        apply(discount, request);
        return toResponse(repository.save(discount));
    }

    @Transactional
    public SiteWideDiscountResponse activate(String discountId) {
        SiteWideDiscount discount = find(discountId);
        discount.setStatus(resolveStatus(discount.getStartTime(), discount.getEndTime(), Instant.now()));
        return toResponse(repository.save(discount));
    }

    @Transactional
    public SiteWideDiscountResponse deactivate(String discountId) {
        SiteWideDiscount discount = find(discountId);
        discount.setStatus(SiteWideDiscountStatus.DISABLED);
        return toResponse(repository.save(discount));
    }

    @Transactional
    public void delete(String discountId) {
        repository.delete(find(discountId));
    }

    public OrderDiscountQuoteResponse findActiveDiscountQuote() {
        Optional<SiteWideDiscount> discount = repository.findAllByOrderByCreatedAtDesc().stream()
                .filter(this::isActiveNow)
                .findFirst();

        return discount.map(this::toQuote).orElseGet(() -> OrderDiscountQuoteResponse.builder()
                .discountSource("SITE_WIDE")
                .applicable(false)
                .reason("No active site-wide discount")
                .build());
    }

    private SiteWideDiscount find(String discountId) {
        return repository
                .findByDiscountId(discountId)
                .orElseThrow(() -> new AppException(ErrorCode.DISCOUNT_NOT_FOUND));
    }

    private void apply(SiteWideDiscount discount, SiteWideDiscountUpsertRequest request) {
        discount.setCode(request.getCode().trim().toUpperCase());
        discount.setName(request.getName().trim());
        discount.setDescription(request.getDescription());
        discount.setDiscountType(request.getDiscountType());
        discount.setDiscountValue(request.getDiscountValue().setScale(2, RoundingMode.HALF_UP));
        discount.setStackableWithShopPromotions(!Boolean.FALSE.equals(request.getStackableWithShopPromotions()));
        discount.setStartTime(request.getStartTime());
        discount.setEndTime(request.getEndTime());
        discount.setStatus(resolveStatus(request.getStartTime(), request.getEndTime(), Instant.now()));
    }

    private void validate(SiteWideDiscountUpsertRequest request, String currentId) {
        if (!request.getStartTime().isBefore(request.getEndTime())) {
            throw new AppException(ErrorCode.INVALID_DISCOUNT_TIME_RANGE);
        }

        String code = request.getCode().trim().toUpperCase();
        boolean duplicated = currentId == null
                ? repository.existsByCode(code)
                : repository.existsByCodeAndDiscountIdNot(code, currentId);
        if (duplicated) {
            throw new AppException(ErrorCode.DISCOUNT_CODE_ALREADY_EXISTS);
        }
    }

    private SiteWideDiscountResponse toResponse(SiteWideDiscount discount) {
        return SiteWideDiscountResponse.builder()
                .discountId(discount.getDiscountId())
                .code(discount.getCode())
                .name(discount.getName())
                .description(discount.getDescription())
                .discountType(discount.getDiscountType())
                .discountValue(discount.getDiscountValue())
                .stackableWithShopPromotions(discount.isStackableWithShopPromotions())
                .startTime(discount.getStartTime())
                .endTime(discount.getEndTime())
                .status(discount.getStatus())
                .createdAt(discount.getCreatedAt())
                .updatedAt(discount.getUpdatedAt())
                .build();
    }

    private OrderDiscountQuoteResponse toQuote(SiteWideDiscount discount) {
        return OrderDiscountQuoteResponse.builder()
                .discountId(discount.getDiscountId())
                .code(discount.getCode())
                .name(discount.getName())
                .discountSource("SITE_WIDE")
                .discountType(discount.getDiscountType().name())
                .discountValue(discount.getDiscountValue().setScale(2, RoundingMode.HALF_UP))
                .stackableWithShopPromotions(discount.isStackableWithShopPromotions())
                .status(discount.getStatus().name())
                .startTime(discount.getStartTime())
                .endTime(discount.getEndTime())
                .applicable(true)
                .build();
    }

    private boolean isActiveNow(SiteWideDiscount discount) {
        Instant now = Instant.now();
        return discount != null
                && discount.getStatus() == SiteWideDiscountStatus.ACTIVE
                && discount.getStartTime() != null
                && discount.getEndTime() != null
                && discount.getStartTime().isBefore(now)
                && discount.getEndTime().isAfter(now);
    }

    private SiteWideDiscountStatus resolveStatus(Instant startTime, Instant endTime, Instant now) {
        if (!startTime.isBefore(endTime)) {
            throw new AppException(ErrorCode.INVALID_DISCOUNT_TIME_RANGE);
        }
        if (!now.isBefore(endTime)) {
            return SiteWideDiscountStatus.EXPIRED;
        }
        if (now.isBefore(startTime)) {
            return SiteWideDiscountStatus.SCHEDULED;
        }
        return SiteWideDiscountStatus.ACTIVE;
    }
}
