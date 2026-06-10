package com.xps.order.dto.responses;

import java.math.BigDecimal;
import java.util.List;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminDashboardResponse {
    long totalUsers;
    long totalOrders;
    BigDecimal revenue;
    long refundCount;
    List<TopSellingProductResponse> topSellingProducts;
}
