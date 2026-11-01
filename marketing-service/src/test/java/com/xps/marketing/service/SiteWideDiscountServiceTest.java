package com.xps.marketing.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.xps.marketing.entity.DiscountType;
import com.xps.marketing.entity.SiteWideDiscount;
import com.xps.marketing.entity.SiteWideDiscountStatus;
import com.xps.marketing.repository.SiteWideDiscountRepository;

@ExtendWith(MockitoExtension.class)
class SiteWideDiscountServiceTest {

    @Mock
    SiteWideDiscountRepository repository;

    @InjectMocks
    SiteWideDiscountService service;

    @Test
    void exposesNonStackingPolicyToAdminAndOrderPricing() {
        Instant now = Instant.now();
        SiteWideDiscount discount = SiteWideDiscount.builder()
                .discountId("sitewide-1")
                .code("GLOBAL10")
                .name("Global 10%")
                .discountType(DiscountType.PERCENTAGE)
                .discountValue(new BigDecimal("10.00"))
                .stackableWithShopPromotions(false)
                .startTime(now.minusSeconds(60))
                .endTime(now.plusSeconds(3600))
                .status(SiteWideDiscountStatus.ACTIVE)
                .createdAt(now)
                .updatedAt(now)
                .build();
        when(repository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(discount));

        assertThat(service.list().getFirst().isStackableWithShopPromotions()).isFalse();
        assertThat(service.findActiveDiscountForCustomers().isStackableWithShopPromotions())
                .isFalse();
        assertThat(service.findActiveDiscountQuote().getStackableWithShopPromotions())
                .isFalse();
    }
}
