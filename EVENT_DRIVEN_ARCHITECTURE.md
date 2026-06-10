# Event-Driven Architecture trong Ecommerce Project

## ✅ HIỆN TẠI: CHỈ CÓ EVENT-DRIVEN

```
┌─────────────────────────────────────────────────────┐
│         EVENT-DRIVEN ARCHITECTURE                   │
│                                                      │
│  Service A → Event → Kafka → Service B (Consumer)  │
│               ↓                                      │
│          Outbox Table ← Guarantee delivery          │
│               ↓                                      │
│          Database persisted events                  │
└─────────────────────────────────────────────────────┘
```

---

## I. EVENT-DRIVEN PATTERN FLOW

### A. Order Creation Flow
```
1️⃣ Client: POST /order
        ↓
2️⃣ Order Service:
   - Create Order (DB)
   - Create OrderItems (DB)
   - Create OutboxEvent (DB) ← All in 1 transaction
   - Return OrderResponse
        ↓
3️⃣ OutboxWorker (Periodic - mỗi 5s):
   - Lấy events từ table
   - Publish ORDER_CREATED → Kafka
        ↓
4️⃣ Product Service (Consumer):
   - @KafkaListener("product-created-topic")
   - Check stock
   - Publish STOCK_RESULT → Kafka
        ↓
5️⃣ Order Service (Consumer):
   - @KafkaListener("stock-result-topic")
   - Update order status
   - Mark order CONFIRMED/REJECTED
```

**Characteristics:**
- ✅ **Asynchronous** - Services không đợi nhau
- ✅ **Loosely coupled** - Services độc lập
- ✅ **Event-based** - Communication via events
- ✅ **Reliable** - Outbox ensures no message loss

---

### B. Event Types Currently Used

#### **Product Service Events:**
```
✅ product-created-topic
   ├─ ProductSearchEventProducer
   └─ Consumed by: Search Service, Order Service

✅ product-updated-topic
   ├─ ProductSearchEventProducer
   └─ Consumed by: Search Service

✅ product-deleted-topic
   ├─ ProductSearchEventProducer
   └─ Consumed by: Search Service

✅ product-price-topic
   ├─ ProductPriceProducer
   └─ Consumed by: Order Service

✅ order-stock-topic
   ├─ Produced by: Order Service
   └─ Consumed by: Product Service

✅ stock-result-topic
   ├─ StockResultProducer
   └─ Consumed by: Order Service
```

#### **Promotion Service Events:**
```
✅ flash-sale-purchase-topic
   ├─ FlashSalePurchaseProducer
   └─ Consumed by: Promotion Service (callback)

✅ promotion-sync-topic
   ├─ PromotionOutboxEventProducer
   └─ Consumed by: Order Service, Product Service
```

#### **Review Service Events:**
```
✅ review-created-topic
   ├─ ReviewEventProducer
   └─ Consumed by: Product Service, Vendor Service

✅ review-updated-topic
   ├─ ReviewEventProducer
   └─ Consumed by: Product Service, Vendor Service

✅ review-deleted-topic
   ├─ ReviewEventProducer
   └─ Consumed by: Product Service, Vendor Service
```

#### **Notification Events:**
```
✅ notification-delivery
   ├─ NotificationProducer (Identity Service)
   └─ Consumed by: Notification Service
```

#### **Order Events:**
```
✅ order-issue-topic
   ├─ Order Service
   └─ Consumed by: Notification Service

✅ order-delivered-topic
   ├─ Order Service
   └─ Consumed by: Order Service (workflow)

✅ payment-refund-completed-topic
   ├─ Produced by: Payment Service (external)
   └─ Consumed by: Order Service
```

---

## II. ARCHITECTURE PATTERN: CHOREOGRAPHY (KHÔNG ORCHESTRATION)

### Current Pattern: **Choreography** (Event-driven without central coordinator)
```
Service A                Service B                Service C
   ↓                        ↓                        ↓
Publish Event A ──→ Consume A, Publish B ──→ Consume B, Publish C
                                ↑                        ↓
                                └────────────────────────┘
                           (Implicit coordination)
```

**Example: Order → Stock → Confirm**
```
Order Service
├─ Create order
├─ Publish ORDER_CREATED
└─ Listen for STOCK_RESULT

Product Service
├─ Listen for ORDER_CREATED
├─ Check stock
└─ Publish STOCK_RESULT

Order Service (again)
├─ Listen for STOCK_RESULT
└─ Confirm/Reject order
```

**❌ NO Central Orchestrator:**
```
❌ Không có SagaOrchestrator service
❌ Không có state machine
❌ Không có centralized flow definition
❌ Không có explicit compensation coordinator
```

---

## III. COMPARISON: EVENT-DRIVEN vs OTHER PATTERNS

### **1. Event-Driven (Current) vs Request-Response**

#### Request-Response (❌ NOT used):
```
Client → Order Service
         ├─ Call Product Service (sync)
         ├─ Call Promotion Service (sync)
         └─ Call Payment Service (sync)
         → Return response

❌ Problems:
- Blocking calls
- Service dependency chain
- Timeout/retry issues
- Tight coupling
- N+1 service calls
```

#### Event-Driven (✅ CURRENT):
```
Client → Order Service
         ├─ Save order
         ├─ Publish event
         └─ Return immediately

         ↓ (Async)

Other Services (async)
├─ Product Service (consume)
├─ Promotion Service (consume)
├─ Notification Service (consume)

✅ Benefits:
- Non-blocking
- Loose coupling
- Better scalability
- Independent scaling
```

---

### **2. Event-Driven vs Saga Orchestration**

#### Saga Orchestration (❌ NOT used):
```
SagaOrchestrator (Central Service)
├─ Step 1: Call Order Service
├─ Step 2: Call Product Service
├─ Step 3: Call Payment Service
└─ Handle failures & compensation

Problems:
❌ Central point of failure
❌ Complex state machine
❌ Tight coupling to orchestrator
❌ Hard to debug
```

#### Event-Driven Choreography (✅ CURRENT):
```
Order Service ──→ EVENT ──→ Product Service
                   ↓              ↓
                 EVENT ──→ Payment Service
                   ↓              ↓
                 EVENT ──→ Notification Service

Benefits:
✅ No central coordinator
✅ Services independent
✅ Easy to add new services
✅ Better decoupling
```

---

### **3. Event-Driven vs CQRS**

#### CQRS (❌ NOT used):
```
Command Side (Write)
├─ Create Order
└─ Update Product

Query Side (Read)
├─ Separate Read DB
├─ Optimized for queries
└─ Eventually consistent

❌ Current: Not separated
```

#### Current (Simple Event-Driven):
```
Single DB
├─ Write: Update directly
├─ Read: Query same DB
└─ Synchronous consistency
```

---

## IV. DETAILED EVENT FLOW DIAGRAM

### Complete Order Processing with All Services

```
                    ┌─────────────────────────────────────────┐
                    │        CLIENT REQUEST                    │
                    │   POST /order with items                │
                    └────────────────┬──────────────────────────┘
                                     │
                    ┌────────────────▼──────────────────────────┐
                    │        ORDER SERVICE                      │
                    │ ✅ @Transactional                         │
                    │ ├─ Save Order → DB                        │
                    │ ├─ Save OrderItems → DB                   │
                    │ ├─ Save OutboxEvent → DB                  │
                    │ │  (type: ORDER_CREATED)                  │
                    │ └─ Return 200 OK                          │
                    └────────────────┬──────────────────────────┘
                                     │
                    ┌────────────────▼──────────────────────────┐
                    │        OUTBOX WORKER                      │
                    │ (Runs every 5 seconds)                    │
                    │ ├─ SELECT * FROM outbox                   │
                    │ │   WHERE sent = false                    │
                    │ ├─ For each event:                        │
                    │ │  └─ Publish to Kafka                    │
                    │ │     (topic: order-created-topic)        │
                    │ └─ UPDATE outbox SET sent = true          │
                    └────────────────┬──────────────────────────┘
                                     │
                 ┌───────────────────┼───────────────────┐
                 │                   │                   │
        ┌────────▼─────────┐  ┌──────▼──────────┐  ┌─────▼──────────┐
        │ PRODUCT SERVICE  │  │NOTIFICATION SVC │  │ SEARCH SERVICE │
        │ (Consumer)       │  │ (Consumer)      │  │ (Consumer)     │
        │                  │  │                 │  │                │
        │ Consume:         │  │ Consume:        │  │ Consume:       │
        │ ORDER_CREATED    │  │ ORDER_CREATED   │  │ PRODUCT_*      │
        │                  │  │                 │  │                │
        │ ├─ Check stock   │  │ ├─ Prepare      │  │ ├─ Index in    │
        │ ├─ Publish       │  │ │   email       │  │ │   ES         │
        │ │  STOCK_RESULT  │  │ └─ Send via     │  │ └─ Update      │
        │ │                │  │    Brevo        │  │    search      │
        │ └─ (async)       │  │    (async)      │  │    index       │
        └────────┬─────────┘  └──────────────────┘  └────────────────┘
                 │
        ┌────────▼─────────┐
        │ ORDER SERVICE    │
        │ (Consumer Again) │
        │                  │
        │ Consume:         │
        │ STOCK_RESULT     │
        │                  │
        │ ├─ If SUCCESS:   │
        │ │  └─ Status:    │
        │ │     CONFIRMED  │
        │ │                │
        │ ├─ If OUT_OF_STK:│
        │ │  └─ Status:    │
        │ │     REJECTED   │
        │ │                │
        │ └─ Save to DB    │
        └─────────────────┘
```

---

## V. OUTBOX PATTERN DETAILS

### How Outbox Ensures Reliability

```
Scenario: Kafka crashes after order saved but before event sent

❌ Without Outbox:
   ├─ Save Order in DB ✅
   ├─ Send to Kafka ❌ (crash)
   └─ Event lost!

✅ With Outbox:
   ├─ Save Order + OutboxEvent (1 transaction) ✅
   ├─ Kafka crash ❌
   ├─ OutboxWorker recovers ✅
   └─ Event resent ✅
```

### OutboxWorker Implementation Details

```java
@Service
@Scheduled(fixedDelay = 5000)  // Every 5 seconds
public void processOutbox() {
    // 1. Get unsent events (polling)
    List<OutboxEvent> events = 
        outboxRepository.findTop20BySentFalseOrderByCreatedAtAsc();
    
    // 2. Process each event
    for (OutboxEvent event : events) {
        try {
            // 3. Publish to Kafka
            outboxEventProducer.publish(event);
            
            // 4. Mark as sent
            event.setSent(true);
            outboxRepository.save(event);
            
        } catch (Exception e) {
            // Silent fail - retry next cycle
            log.error("Failed to publish event: " + event.getId());
        }
    }
}
```

### Pros & Cons

```
✅ PROS:
- No message loss (at-least-once delivery)
- Simple to implement
- Easy to debug (check DB)
- Existing DB transaction
- Cost-effective (use existing DB)

❌ CONS:
- Eventual consistency (5s delay)
- Polling overhead
- Not true real-time
- Manual compensation logic
- Outbox table grows
```

---

## VI. EVENT TYPES & CONSUMPTION PATTERNS

### Pattern 1: Fire & Forget
```java
@Service
public class ProductSearchEventProducer {
    public void publish(ProductSearchEvent event) {
        kafkaTemplate.send("product-created-topic", event);
        // Done - don't wait for response
    }
}
```

### Pattern 2: Request-Reply (Quasi-sync)
```
Order Service:
├─ Publish: ORDER_CREATED
└─ Wait for: STOCK_RESULT (with timeout)

❌ NOT USED in current system
```

### Pattern 3: Event Sourcing (Audit Trail)
```
Order Service:
├─ Save all state changes as events
├─ Order Created → Event
├─ Order Status Updated → Event
└─ Order Refunded → Event

❌ NOT FULLY IMPLEMENTED
(Only Outbox events, not all state changes)
```

---

## VII. DATA FLOW EXAMPLE: FLASH SALE PURCHASE

```
1. Client: POST /flash-sale/purchase
   ├─ Item ID: item-123
   ├─ Quantity: 2
   └─ Idempotency Key: uuid-456

2. Promotion Service (FlashSaleService.purchase):
   ├─ @Transactional
   ├─ Validate promotion active
   ├─ Check idempotency → already purchased?
   ├─ ✅ Increment user buy count (Redis)
   │  └─ If fail → COMPENSATE (undo increment)
   ├─ ✅ Decrement stock (Redis)
   │  └─ If negative → COMPENSATE (undo both)
   ├─ Save FlashSalePurchase (DB)
   ├─ Publish: FLASH_SALE_PURCHASE_EVENT
   │  └─ Via Kafka (flashSalePurchaseProducer)
   └─ Return 200 OK

3. Promotion Service Consumer (FlashSalePurchaseConsumer):
   ├─ @KafkaListener
   ├─ Receive: FLASH_SALE_PURCHASE_EVENT
   ├─ Update PromotionItem.soldQuantity
   └─ Save to DB

4. OutboxWorker (Promotion):
   ├─ Every 5s poll
   ├─ Find OutboxEvent (type: PROMOTION_SYNC)
   ├─ Publish: PROMOTION_SYNC_EVENT → Kafka
   └─ Mark sent

5. Order Service Consumer (PromotionSyncConsumer):
   ├─ @KafkaListener
   ├─ Receive: PROMOTION_SYNC_EVENT
   ├─ Update VariantPromotionMirror
   └─ Cache updated pricing
```

---

## VIII. MESSAGING GUARANTEES

### Current Setup: At-Least-Once Delivery

```
┌──────────────────────────────────┐
│ Kafka Configuration              │
├──────────────────────────────────┤
│ Producer:                        │
│ ├─ acks: all (default)           │
│ ├─ retries: 3                    │
│ └─ linger.ms: 10                 │
│                                  │
│ Consumer:                        │
│ ├─ auto.offset.reset: latest     │
│ ├─ enable.auto.commit: true      │
│ └─ max.poll.records: 500         │
└──────────────────────────────────┘

Result:
✅ Messages may be duplicated
✅ Messages won't be lost
✅ Consumers must be idempotent

Implementation:
└─ Use idempotencyKey for deduplication
```

---

## IX. CURRENT LIMITATIONS

### 1. No Central Visibility
```
❌ Cannot see complete flow at a glance
❌ Need to monitor each service's consumer
❌ Difficult to debug end-to-end flow
```

### 2. No Explicit Compensation
```
❌ If step fails, manual intervention needed
❌ No automatic rollback
❌ Only Flash Sale has compensating logic
```

### 3. Eventual Consistency
```
❌ 5s delay before events are sent
❌ Services may see stale data temporarily
❌ Not suitable for real-time requirements
```

### 4. No Saga State Machine
```
❌ Cannot track saga progress
❌ Cannot replay failed workflows
❌ No workflow versioning
```

---

## X. BENEFITS OF CURRENT EVENT-DRIVEN

### ✅ Loose Coupling
```
Services don't know about each other
├─ Product Service doesn't know Order Service
├─ Order Service doesn't know Notification Service
└─ Can evolve independently
```

### ✅ Scalability
```
Each service scales independently
├─ Product Service: 10 instances
├─ Order Service: 5 instances
├─ Notification Service: 2 instances
└─ Each optimized for its workload
```

### ✅ Resilience
```
One service down ≠ whole system down
├─ Product Service down?
│  └─ Orders still process (eventual check)
├─ Notification Service down?
│  └─ Orders still process
└─ System degrades gracefully
```

### ✅ Flexibility
```
Easy to add new services
├─ New Analytics Service?
│  └─ Just consume existing events
├─ New Recommendation Service?
│  └─ Just add consumer
└─ No changes to existing services
```

---

## XI. SUMMARY TABLE

| Aspect | Status | Implementation |
|--------|--------|-----------------|
| **Event-Driven** | ✅ YES | Order Service, Product Service, etc. |
| **Choreography** | ✅ YES | Events flow between services |
| **Outbox Pattern** | ✅ YES | Order Service, Promotion Service |
| **Saga Orchestration** | ❌ NO | No central coordinator |
| **Saga Choreography** | ❌ NO | No explicit compensation |
| **CQRS** | ❌ NO | Single DB, not separated |
| **Event Sourcing** | ⚠️ PARTIAL | Only Outbox events, not all state |
| **Request-Response** | ❌ NO | Only async events |
| **At-Least-Once** | ✅ YES | Outbox ensures no loss |
| **Idempotency** | ✅ YES | Flash Sale uses idempotencyKey |

---

## XII. ARCHITECTURE DIAGRAM: COMPLETE

```
┌─────────────────────────────────────────────────────────────────┐
│                        API GATEWAY                               │
│                    (Port 8080 + routing)                         │
└────┬────────────────────────────────────────────────────────────┘
     │
     ├─── /order ─────────────────┐
     ├─── /product ────────────────┤
     ├─── /promotion ──────────────┼─→ Microservices
     ├─── /search ────────────────┤   (Event-driven)
     ├─── /review ────────────────┤
     ├─── /notification ──────────┤
     └─── /vendor ────────────────┘
                                    ↓
     ┌─────────────────────────────────────────────────────────┐
     │           MICROSERVICES (Choreography)                  │
     │                                                         │
     │ Order Service ───┐                                      │
     │ Product Service │                                      │
     │ Promotion SVC   ├──→ Publish Events (OutboxWorker)    │
     │ Review Service  │                                      │
     │ Vendor Service  │                                      │
     │ Notification    │                                      │
     │ Search Service  │                                      │
     └────────┬────────────────────────────────────────────────┘
              │
     ┌────────▼────────────────────────────────────────────────┐
     │              KAFKA MESSAGE BROKER                        │
     │ (Central communication hub - not orchestrator)          │
     │                                                         │
     │ Topics:                                                 │
     │ ├─ product-created-topic                               │
     │ ├─ order-stock-topic                                   │
     │ ├─ stock-result-topic                                  │
     │ ├─ flash-sale-purchase-topic                           │
     │ ├─ promotion-sync-topic                                │
     │ ├─ review-*-topics                                     │
     │ ├─ notification-delivery                               │
     │ └─ order-*-topics                                      │
     └────────┬────────────────────────────────────────────────┘
              │
     ┌────────▼────────────────────────────────────────────────┐
     │            EVENT CONSUMERS                              │
     │ (Choreography - Each service handles own events)       │
     │                                                         │
     │ Product Service: @KafkaListener(order-stock-topic)     │
     │ Order Service: @KafkaListener(stock-result-topic)      │
     │ Search Service: @KafkaListener(product-*-topics)       │
     │ Vendor Service: @KafkaListener(review-*-topics)        │
     │ Notification SVC: @KafkaListener(order-*-topics)       │
     └────────┬────────────────────────────────────────────────┘
              │
     ┌────────▼────────────────────────────────────────────────┐
     │     DATABASES (Per service - No shared DB)             │
     │                                                         │
     │ ├─ PostgreSQL (Orders, Products, Promotions)           │
     │ ├─ MongoDB (Chat, Notifications)                       │
     │ ├─ Neo4j (User profiles, relationships)                │
     │ ├─ Elasticsearch (Product search index)                │
     │ └─ Redis (Cache: Flash sale stock, shop info)          │
     └─────────────────────────────────────────────────────────┘

KEY CHARACTERISTICS:
✅ Event-Driven Only (NO Saga Pattern)
✅ Choreography Pattern (NO Central Orchestrator)
✅ Outbox Pattern (Reliability)
✅ Loosely Coupled Services
✅ Independent Scaling
✅ Graceful Degradation
```

---

## XIII. CONCLUSION

**Hiện tại: EVENT-DRIVEN CHOREOGRAPHY**

```
What you HAVE:
✅ Event-Driven Architecture
✅ Asynchronous communication
✅ Loosely coupled services
✅ Kafka message broker
✅ Outbox pattern for reliability
✅ Eventual consistency

What you DON'T HAVE:
❌ Saga Pattern (no orchestration/choreography saga)
❌ Central coordinator
❌ Explicit compensation handler
❌ CQRS
❌ Full Event Sourcing
❌ Request-Response synchronous flow

Why?
Because current workflows are simple enough:
Order → Check Stock → Confirm (3 steps max)
Flash Sale → Increment Counter → Decrement Stock (2 steps)
No need for complex Saga pattern overhead
```

