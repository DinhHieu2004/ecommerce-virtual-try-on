package com.xps.order.dto.responses;

import java.math.BigDecimal;
import java.time.Instant;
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
public class DashboardAnalyticsResponse {
    Instant from;
    Instant to;
    long totalOrders;
    long completedOrders;
    long cancelledOrders;
    BigDecimal revenue;
    BigDecimal averageOrderValue;
    List<DashboardTimeSeriesPointResponse> revenueSeries;
    List<DashboardStatusBreakdownResponse> statusBreakdown;
    List<TopSellingProductResponse> topSellingProducts;
}
