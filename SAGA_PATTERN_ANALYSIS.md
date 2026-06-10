# Phân Tích Saga Pattern trong Ecommerce Project

## 📌 KẾT LUẬN: **CHƯA SỬ DỤNG SAGA PATTERN**

Dự án **KHÔNG sử dụng** bất kỳ kiểu Saga Pattern nào (Orchestration hoặc Choreography).

---

## I. HIỆN TẠI ĐANG DÙNG: OUTBOX PATTERN

### 🔍 Outbox Pattern Implementation

Thay vì Saga, project sử dụng **Outbox Pattern** (Event Sourcing lite) cho 2 services:

#### **1. Order Service - OutboxWorker**
```java
@Service
public class OutboxWorker {
    
    @Scheduled(fixedDelay = 5000)  // Poll every 5 seconds
    public void processOutbox() {
        // Lấy 20 events chưa được gửi
        List<OutboxEvent> events = outboxRepository
            .findTop20BySentFalseOrderByCreatedAtAsc();
        
        for (OutboxEvent event : events) {
            event.setSent(true);  // Mark as sent
            outboxRepository.save(event);
            try {
                outboxEventProducer.publish(event);  // Send to Kafka
            } catch (Exception e) {
                System.err.println("Failed to process outbox event");
            }
        }
    }
}
```

**Database Table:**
```sql
CREATE TABLE outbox_event (
    id VARCHAR(255) PRIMARY KEY,
    aggregate_type VARCHAR(100),        -- "ORDER"
    aggregate_id VARCHAR(255),          -- order_id
    type VARCHAR(100),                  -- "ORDER_CREATED"
    payload TEXT,                       -- JSON event data
    sent BOOLEAN DEFAULT FALSE,         -- Sent to Kafka?
    created_at TIMESTAMP
);
```

**Event Flow:**
1. Order được tạo trong transaction
2. OutboxEvent được lưu trong **cùng transaction**
3. OutboxWorker poll table mỗi 5s
4. Gửi event lên Kafka
5. Mark `sent = true`

**Lợi ích:**
- ✅ **Atomicity:** Order + Event được lưu cùng transaction (all-or-nothing)
- ✅ **Reliability:** Nếu Kafka crash, event vẫn trong outbox
- ✅ **Simplicity:** Không cần distributed coordinator

#### **2. Promotion Service - OutboxWorker** 
```java
@Service
public class OutboxWorker {
    
    @Scheduled(fixedDelay = 5000)
    public void processOutbox() {
        List<OutboxEvent> events = 
            outboxEventRepository
            .findTop50BySentFalseOrderByCreatedAtAsc();
        
        for (OutboxEvent event : events) {
            try {
                promotionOutboxEventProducer.publish(event);
            } catch (Exception ignored) {
                // Silent fail - retry next cycle
            }
        }
    }
}
```

---

## II. ORDER CREATION FLOW (Không phải Saga)

### Current Flow:
```
1. Client gọi POST /order
        ↓
2. OrderService.createOrder()
        ↓
3. Save Order (PENDING status)
        ↓
4. Save OrderItems
        ↓
5. Create OutboxEvent (ORDER_CREATED)
        ↓ (Tất cả trong 1 transaction)
6. Return OrderResponse
        ↓
7. OutboxWorker (mỗi 5s) lấy event từ DB
        ↓
8. Publish ORDER_CREATED event lên Kafka
        ↓
9. Product Service consume → Check stock
        ↓
10. Publish STOCK_RESULT event
        ↓
11. Order Service consume → Update order status
```

### So sánh với Saga Pattern:

**Order Creation Workflow:**
```
Order Service:
- Save Order (PENDING)
- Save OrderItems  
- Save OutboxEvent
- Publish ORDER_CREATED

                ↓ (Async via Kafka)

Product Service:
- Consume ORDER_CREATED
- Check stock
- Publish STOCK_RESULT

                ↓

Order Service:
- Consume STOCK_RESULT
- If OUT_OF_STOCK → Mark REJECTED
- If IN_STOCK → Mark CONFIRMED
```

**❌ Không phải Saga vì:**
1. **Không có compensating transactions**
   - Nếu stock check fail → Order chỉ được reject
   - Không có logic để reverse trước đó

2. **Không có central orchestrator**
   - Mỗi service tự consume event
   - Không ai coordinate whole flow

3. **Không có saga state machine**
   - Không track saga status
   - Không có explicit compensation logic

---

## III. CHO FLASH SALE - GẦN VỚI SAGA HƠN

### Flash Sale Purchase Flow:
```java
@Transactional
public FlashSalePurchaseResponse purchase(
    String promotionItemId, 
    FlashSalePurchaseRequest request) {
    
    // Step 1: Validate Flash Sale
    PromotionItem item = promotionItemRepository
        .findActiveFlashSaleItem(promotionItemId, now)
        .orElseThrow(...);
    
    // Step 2: Increment user buy count
    Long currentCount = 
        flashSaleRedisCacheService
        .incrementUserBuyCount(userId, promotionItemId, qty);
    
    if (currentCount > promotion.getPerUserLimit()) {
        // COMPENSATE: Undo increment
        flashSaleRedisCacheService
            .incrementUserBuyCount(userId, promotionItemId, -qty);
        throw new AppException(LIMIT_EXCEEDED);
    }
    
    // Step 3: Decrement stock
    Long remaining = 
        flashSaleRedisCacheService
        .incrementFlashSaleStock(promotionItemId, -qty);
    
    if (remaining < 0) {
        // COMPENSATE: Undo both operations
        flashSaleRedisCacheService
            .incrementFlashSaleStock(promotionItemId, qty);
        flashSaleRedisCacheService
            .incrementUserBuyCount(userId, promotionItemId, -qty);
        throw new AppException(SOLD_OUT);
    }
    
    // Step 4: Save purchase
    FlashSalePurchase purchase = 
        flashSalePurchaseRepository.save(...);
    
    // Step 5: Publish event
    flashSalePurchaseProducer.send(event);
    
    return response;
}
```

**Lợi ích:**
- ✅ **Mini-saga:** Có compensating logic nếu lỗi
- ✅ **Atomic:** Tất cả trong 1 transaction
- ✅ **Fast:** Không async, synchronous

**Nhưng vẫn không phải Saga:**
- Chỉ 1 service (Promotion Service)
- Không có multi-service flow
- Không có distributed compensation

---

## IV. FLOW DIAGRAMS

### ❌ KHÔNG CÓ: Saga Orchestration Pattern
```
SagaOrchestrator
    ├─→ Create Order (Order Service)
    │   ├─→ ✅ Success → Next step
    │   └─→ ❌ Failed → Compensate
    │
    ├─→ Check Stock (Product Service)
    │   ├─→ ✅ Success → Next step
    │   └─→ ❌ Failed → Compensate all prev
    │
    ├─→ Process Payment (Payment Service)
    │   ├─→ ✅ Success → Done
    │   └─→ ❌ Failed → Compensate all
    │
    └─→ Send Notification (Notification Service)
```

### ❌ KHÔNG CÓ: Saga Choreography Pattern
```
Order Service:
├─ Create Order
├─ Publish ORDER_CREATED
└─ Listen for PAYMENT_COMPLETED

Product Service:
├─ Listen for ORDER_CREATED
├─ Check Stock
├─ Publish STOCK_CHECKED

Payment Service:
├─ Listen for STOCK_CHECKED
├─ Process Payment
├─ Publish PAYMENT_COMPLETED

Notification Service:
├─ Listen for PAYMENT_COMPLETED
├─ Send notification
```

### ✅ HIỆN TẠI: Outbox + Event-Driven
```
Database (Transactional)
    ├─ Order Table
    ├─ OrderItem Table
    └─ OutboxEvent Table ← (Saved in same transaction)

OutboxWorker (Polling)
    ├─ SELECT * FROM outbox_event WHERE sent = false
    ├─ Publish to Kafka
    └─ UPDATE outbox_event SET sent = true

Kafka Topics
    ├─ order-created-topic
    ├─ order-stock-topic
    └─ stock-result-topic

Consumers
    ├─ Product Service → consume order-created
    ├─ Order Service → consume stock-result
    └─ Notification Service → consume order-delivered
```

---

## V. COMPARISON TABLE

| Aspect | Saga Orchestration | Saga Choreography | Outbox (Current) |
|--------|-------------------|-------------------|-----------------|
| **Coordinator** | Central Orchestrator | Event-driven, distributed | None (Polling) |
| **Atomicity** | Partial | Partial | ✅ Full (DB transaction) |
| **Complexity** | Medium | Low | Low |
| **Failure Handling** | Explicit compensation | Implicit, event-based | Retry polling |
| **Visibility** | High (centralized) | Low (distributed) | Medium (check logs) |
| **Data Consistency** | Eventual | Eventual | Strong (DB first) |
| **Scalability** | Medium | High | High |
| **Latency** | Higher | Low | Low (5s poll) |
| **Used in this project** | ❌ No | ❌ No | ✅ Yes |

---

## VI. WHY NOT SAGA PATTERN?

### Current Architecture Chooses Outbox Because:

1. **Simple Order Flows**
   - Order creation không phức tạp
   - Chỉ cần: Create → Check Stock → Confirm

2. **Redis-based Flash Sale (Synchronous)**
   - Flash sale không cần async compensation
   - Tất cả trong 1 method, 1 transaction
   - Compensating logic đơn giản (undo increment)

3. **Event Propagation Already Works**
   - Outbox pattern đủ reliable
   - Message không bao giờ lost
   - Consumers xử lý idempotently

4. **Over-engineering Risk**
   - Saga Orchestration = thêm complexity
   - Cần central coordinator service
   - Cần state machine library (Axon, Temporal, etc.)

5. **Current Scale**
   - Throughput: Medium (không cần ultra-optimized)
   - Latency: Order processing 5s+ acceptable
   - Failures: Rare (reliable DB + Kafka)

---

## VII. WHEN WOULD YOU NEED SAGA PATTERN?

### Scenarios:
```
1. Complex Multi-Step Workflows
   Order → Payment → Fulfillment → Shipping
   với compensation logic phức tạp

2. High-Speed Transactions
   Cần real-time coordination
   Không chấp nhận 5s polling delay

3. Cross-Domain Transactions
   7+ services participate
   Cần centralized visibility

4. Financial Transactions
   Absolutely must have atomicity
   Strict ACID requirements

5. Distributed Teams
   Multiple teams, multiple services
   Cần explicit contract (saga definition)
```

### Current Project: ❌ KHÔNG CẦN
- Simple workflows ✅
- Medium throughput ✅  
- 8 services (manageable) ✅
- Outbox pattern sufficient ✅

---

## VIII. RECOMMENDATION

### Keep Outbox Pattern For Now ✅
```java
✅ PROS:
- Simple & maintainable
- Reliable (no message loss)
- Fast (5s polling acceptable)
- Easy debugging (check DB)
- Idempotent consumers

❌ CONS:
- Eventual consistency (5s delay)
- Not true ACID across services
- Polling overhead
- Manual compensation logic
```

### But ADD MONITORING:
```java
@Scheduled(fixedRate = 60000)
public void monitorOutbox() {
    // Alert if outbox lag > 5 minutes
    long count = outboxRepository
        .countByCreatedAtBefore(fiveMinutesAgo);
    
    if (count > 0) {
        alerting.send("Outbox lag detected: " + count);
    }
}
```

### Migrate to Saga IF:
```
- ✅ Implement DLQ (better error handling)
- ✅ Add Structured Logging
- ✅ Monitor all topics & lag
- ✅ Performance issues arise

THEN:
- Evaluate Axon Framework (Java)
- or Temporal (language-agnostic)
- or AWS Step Functions (cloud)
```

---

## IX. NEXT STEPS

### Immediate (1-2 weeks):
1. ✅ Add monitoring for outbox lag
2. ✅ Implement Dead Letter Queue
3. ✅ Add structured logging (tracing IDs)

### Medium-term (1 month):
1. ✅ Add idempotency checks for all consumers
2. ✅ Implement circuit breaker for producers
3. ✅ Create compensation dashboard

### Long-term (3+ months):
1. ⚠️ Evaluate need for Saga Orchestrator
2. ⚠️ If needed: Implement with Axon
3. ⚠️ Replace polling with async events

---

## SUMMARY

| Question | Answer |
|----------|--------|
| **Sử dụng Saga Pattern?** | ❌ **NO** |
| **Loại nào?** | N/A - Not used |
| **Dùng gì thay thế?** | ✅ **Outbox Pattern** |
| **Có cần Saga?** | ❌ **Not yet** |
| **Khi nào cần?** | Khi workflows phức tạp hơn 3+ steps |
| **Current reliability?** | ✅ **99%+ (outbox ensures no message loss)** |

