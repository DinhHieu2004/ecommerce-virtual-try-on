package com.xps.marketing.service;

import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.xps.marketing.dto.internal.VoucherUsageRequest;
import com.xps.marketing.entity.Voucher;
import com.xps.marketing.entity.VoucherStatus;
import com.xps.marketing.entity.VoucherUsage;
import com.xps.marketing.entity.VoucherUsageStatus;
import com.xps.marketing.exception.AppException;
import com.xps.marketing.repository.VoucherRepository;
import com.xps.marketing.repository.VoucherUsageRepository;

@ExtendWith(MockitoExtension.class)
class VoucherUsageServiceTest {

    @Mock
    VoucherUsageRepository usageRepository;

    @Mock
    VoucherRepository voucherRepository;

    @InjectMocks
    VoucherUsageService voucherUsageService;

    @Test
    void retryingSameOrderAndPayloadIsIdempotent() {
        Voucher voucher = voucher();
        VoucherUsage existing = usage();
        VoucherUsageRequest request = request(new BigDecimal("100.00"));
        when(voucherRepository.findByCodeForUpdate("SAVE10")).thenReturn(Optional.of(voucher));
        when(usageRepository.findByOrderIdForUpdate("order-1")).thenReturn(Optional.of(existing));

        VoucherUsage result = voucherUsageService.recordUsage(request);

        assertSame(existing, result);
        verify(usageRepository, never()).save(existing);
        verify(voucherRepository, never()).save(voucher);
    }

    @Test
    void retryingOrderWithDifferentDiscountIsRejected() {
        Voucher voucher = voucher();
        when(voucherRepository.findByCodeForUpdate("SAVE10")).thenReturn(Optional.of(voucher));
        when(usageRepository.findByOrderIdForUpdate("order-1")).thenReturn(Optional.of(usage()));

        assertThrows(AppException.class, () -> voucherUsageService.recordUsage(request(new BigDecimal("99.00"))));
    }

    private Voucher voucher() {
        return Voucher.builder()
                .voucherId("voucher-1")
                .code("SAVE10")
                .status(VoucherStatus.ACTIVE)
                .usedCount(1)
                .usageLimit(10)
                .perUserLimit(1)
                .build();
    }

    private VoucherUsage usage() {
        return VoucherUsage.builder()
                .voucherId("voucher-1")
                .voucherCode("SAVE10")
                .userId("user-1")
                .orderId("order-1")
                .orderAmount(new BigDecimal("1000.00"))
                .discountAmount(new BigDecimal("100.00"))
                .status(VoucherUsageStatus.ACTIVE)
                .build();
    }

    private VoucherUsageRequest request(BigDecimal discount) {
        return VoucherUsageRequest.builder()
                .voucherCode("save10")
                .userId("user-1")
                .orderId("order-1")
                .orderAmount(new BigDecimal("1000.00"))
                .discountAmount(discount)
                .build();
    }
}
