package com.xps.order.kafka.dto;

import java.time.Instant;

public record OrderDeliveredEvent(String orderId, Instant deliveredAt) {}
