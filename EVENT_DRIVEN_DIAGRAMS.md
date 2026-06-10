# Visual Diagrams - Event-Driven Architecture

## 1. COMPLETE ORDER PROCESSING FLOW

```
┌──────────────────────────────────────────────────────────────────────┐
│                           CLIENT                                      │
│                      POST /order                                      │
└──────────────────────────┬───────────────────────────────────────────┘
                           │
                           ▼
        ┌──────────────────────────────────────┐
        │      API GATEWAY (Port 8080)         │
        │  Route: /order → Order Service       │
        └──────────────────┬───────────────────┘
                           │
                           ▼
        ┌──────────────────────────────────────┐
        │ ORDER SERVICE (Port 8087)            │
        │                                      │
        │ @Transactional                       │
        │ ├─ Save Order to DB                  │
        │ ├─ Save OrderItems to DB             │
        │ ├─ Create OutboxEvent                │
        │ │  {                                 │
        │ │   type: "ORDER_CREATED",           │
        │ │   orderId: "order-123",            │
        │ │   items: [...]                     │
        │ │  }                                 │
        │ └─ Return 200 OK                     │
        └──────────────────┬───────────────────┘
                           │
                    (Wait 5 seconds)
                           │
                           ▼
        ┌──────────────────────────────────────┐
        │   OUTBOX WORKER (Periodic Task)      │
        │                                      │
        │ @Scheduled(fixedDelay=5000)          │
        │ ├─ SELECT * FROM outbox_event        │
        │ │   WHERE sent = false               │
        │ ├─ For each event:                   │
        │ │  ├─ Publish to Kafka               │
        │ │  └─ UPDATE sent = true             │
        │ └─ Sleep 5 seconds, repeat           │
        └──────────────────┬───────────────────┘
                           │
        ┌──────────────────┴───────────────────┐
        │                                      │
        ▼                                      ▼
KAFKA TOPIC                            KAFKA TOPIC
"order-created-topic"                  "notification-delivery"
        │                                      │
        │ (5 concurrent partitions)            │ (3 partitions)
        │                                      │
        ├──────────────────┬────────────────────┤
        │                  │                    │
        ▼                  ▼                    ▼
   PRODUCT         SEARCH          NOTIFICATION
   SERVICE         SERVICE         SERVICE
   (Port 8089)     (Port 8088)      (Port 8082)
        │                  │              │
        │ Stock Check:     │ Index Update:│ Send Email:
        │ 1. Check stock   │ 1. Parse     │ 1. Extract
        │ 2. Publish       │    event     │    email
        │    STOCK_RESULT  │ 2. Index     │ 2. Call Brevo
        │                  │    product   │ 3. Log sent
        │                  │    in ES     │
        └──────┬───────────┴──────────────┘
               │
               ▼
        KAFKA TOPIC
        "stock-result-topic"
               │
               ▼
        ORDER SERVICE (again)
        (Consumer: StockResultConsumer)
               │
               ├─ If OUT_OF_STOCK:
               │  └─ Update status = REJECTED
               │
               └─ If IN_STOCK:
                  └─ Update status = CONFIRMED
                  
                  
✅ RESULT: Order processing complete (async)
Timeline: 0ms (sync) + 5-500ms (async events)
```

---

## 2. FLASH SALE PURCHASE FLOW (WITH COMPENSATION)

```
┌────────────────────────────────────────────────────┐
│ CLIENT: POST /flash-sale/purchase                  │
│ {                                                   │
│   promotionItemId: "item-123",                     │
│   quantity: 2,                                      │
│   idempotencyKey: "uuid-456"                       │
│ }                                                   │
└────────────────────────┬───────────────────────────┘
                         │
                         ▼
        ┌────────────────────────────────────┐
        │ PROMOTION SERVICE                  │
        │ FlashSaleService.purchase()        │
        │                                    │
        │ @Transactional                     │
        └────────────────┬───────────────────┘
                         │
                    ✅ STEP 1
                         │
                         ▼
        ┌────────────────────────────────────┐
        │ Validate Flash Sale Active?        │
        │                                    │
        │ ✅ YES → Continue                  │
        │ ❌ NO  → Throw Exception           │
        └────────────────┬───────────────────┘
                         │
                    ✅ STEP 2
                         │
                         ▼
        ┌────────────────────────────────────┐
        │ Check Idempotency Key              │
        │ (Already purchased by this user?)  │
        │                                    │
        │ ✅ NOT found → Continue            │
        │ ⚠️  FOUND    → Return cached       │
        └────────────────┬───────────────────┘
                         │
                    ✅ STEP 3
                         │
                         ▼
        ┌────────────────────────────────────┐
        │ INCREMENT USER BUY COUNT (Redis)   │
        │                                    │
        │ flashSaleRedisCacheService         │
        │ .incrementUserBuyCount(            │
        │    userId, itemId, qty=2           │
        │ )                                  │
        │                                    │
        │ ✅ New count = 5                   │
        └────────────────┬───────────────────┘
                         │
                    ✅ VALIDATION CHECK
                         │
                         ▼
        ┌────────────────────────────────────┐
        │ Check Per-User Limit               │
        │ if (count > limit) {               │
        │   // COMPENSATE                    │
        │   incrementUserBuyCount(           │
        │     userId, itemId, qty=-2         │
        │   )                                │
        │   throw Exception                  │
        │ }                                  │
        │                                    │
        │ ✅ Count=5 ≤ Limit=100 → Continue │
        └────────────────┬───────────────────┘
                         │
                    ✅ STEP 4
                         │
                         ▼
        ┌────────────────────────────────────┐
        │ DECREMENT STOCK (Redis)            │
        │                                    │
        │ flashSaleRedisCacheService         │
        │ .incrementFlashSaleStock(          │
        │    itemId, delta=-2                │
        │ )                                  │
        │                                    │
        │ ✅ New stock = 498                 │
        └────────────────┬───────────────────┘
                         │
                    ✅ VALIDATION CHECK
                         │
                         ▼
        ┌────────────────────────────────────┐
        │ Check Stock Availability           │
        │ if (remaining < 0) {               │
        │   // COMPENSATE BOTH               │
        │   incrementFlashSaleStock(         │
        │     itemId, delta=+2               │
        │   )                                │
        │   incrementUserBuyCount(           │
        │     userId, itemId, qty=-2         │
        │   )                                │
        │   throw Exception                  │
        │ }                                  │
        │                                    │
        │ ✅ Stock=498 ≥ 0 → Continue       │
        └────────────────┬───────────────────┘
                         │
                    ✅ STEP 5
                         │
                         ▼
        ┌────────────────────────────────────┐
        │ SAVE PURCHASE (DB)                 │
        │                                    │
        │ FlashSalePurchase {                │
        │   purchaseId: "purchase-789",      │
        │   userId: "user-1",                │
        │   promotionItemId: "item-123",     │
        │   quantity: 2,                     │
        │   status: PENDING,                 │
        │   idempotencyKey: "uuid-456"       │
        │ }                                  │
        │                                    │
        │ ✅ Saved to DB                     │
        └────────────────┬───────────────────┘
                         │
                    ✅ STEP 6
                         │
                         ▼
        ┌────────────────────────────────────┐
        │ PUBLISH EVENT (Kafka)              │
        │                                    │
        │ Topic: flash-sale-purchase-topic   │
        │ Event: {                           │
        │   purchaseId: "purchase-789",      │
        │   quantity: 2,                     │
        │   promotionItemId: "item-123"      │
        │ }                                  │
        │                                    │
        │ ✅ Published                       │
        └────────────────┬───────────────────┘
                         │
                    (End of transaction)
                         │
                         ▼
        ┌────────────────────────────────────┐
        │ RETURN 200 OK                      │
        │ {                                  │
        │   purchaseId: "purchase-789",      │
        │   status: "PENDING"                │
        │ }                                  │
        └────────────────────────────────────┘

═══════════════════════════════════════════════════
ASYNC (After response sent to client)

        OUTBOX WORKER (if event goes to outbox)
             ↓
        KAFKA BROKER
             ↓
        FlashSalePurchaseConsumer
             ├─ Update PromotionItem.soldQuantity
             └─ Save to DB

═══════════════════════════════════════════════════

KEY DIFFERENCES FROM SAGA PATTERN:
✅ Has compensation logic (within 1 service)
✅ Synchronous execution (not distributed)
✅ All-or-nothing (single @Transactional)
❌ Not multi-service flow
❌ Not distributed saga
```

---

## 3. EVENT-DRIVEN vs SAGA ORCHESTRATION

```
╔════════════════════════════════════════════════════════════╗
║         EVENT-DRIVEN (Current Implementation)             ║
╚════════════════════════════════════════════════════════════╝

Service A                    Kafka                    Service B
   │                          │                          │
   ├─ Save data              │                          │
   ├─ Publish event ─────────┼──→ Topic              │
   └─ Return response        │                          │
                             │                      ┌─ Consume event
                             │                      ├─ Process data
                             │                      ├─ Update state
                             │                      └─ Publish result
                             │                         │
                             │ ◄────── Result event ───┤
                             │                          │
Service A (again)            │                          │
├─ Consume result ◄──────────┼                          │
├─ Update state             │                          │
└─ (Async/eventual)         │                          │

NO CENTRAL COORDINATOR
Each service acts independently
Choreography pattern


╔════════════════════════════════════════════════════════════╗
║         SAGA ORCHESTRATION (Not Used)                     ║
╚════════════════════════════════════════════════════════════╝

                    SagaOrchestrator
                    (Central Service)
                         │
        ┌────────────────┼────────────────┐
        │                │                │
        ▼                ▼                ▼
    Service A       Service B        Service C
    
State Flow:
1. Orchestrator calls Service A
2. If success → Call Service B
3. If success → Call Service C
4. If failure → Compensation sequence
   └─ Compensate C → Compensate B → Compensate A

CENTRAL COORDINATOR
Single point of control
Explicit state machine
Easier to track & debug
But more complex
```

---

## 4. MESSAGE FLOW WITH OUTBOX

```
┌─────────────────────────────────────────────────────────────┐
│                    DATABASE TRANSACTION                      │
└─────────────────────────────────────────────────────────────┘

   ┌──────────────────────┬──────────────────────┐
   │                      │                      │
   ▼                      ▼                      ▼
TABLE: orders       TABLE: order_items     TABLE: outbox_event
   │                      │                      │
   ├─ id             ├─ id                 ├─ id
   ├─ user_id       ├─ order_id           ├─ type: "ORDER_CREATED"
   ├─ status        ├─ product_id         ├─ payload: {JSON}
   ├─ created_at    ├─ quantity           ├─ sent: false ← Key
   │                ├─ price              ├─ created_at
   │                └─ created_at         │
   │                                       └─ Will be sent by worker

   All saved in SINGLE TRANSACTION
   ✅ All succeed together
   ❌ All fail together
   
┌─────────────────────────────────────────────────────────────┐
│              Response sent to client: 200 OK                │
└─────────────────────────────────────────────────────────────┘

   ┌──────────────────────────────────────────┐
   │  OutboxWorker (Runs every 5 seconds)    │
   │                                          │
   │  SELECT * FROM outbox_event              │
   │  WHERE sent = false                      │
   │  ORDER BY created_at ASC                 │
   │  LIMIT 20                                │
   │                                          │
   │  Result: [Event1, Event2, ...]          │
   └──────────────────────────────────────────┘
        │
        ▼
   ┌──────────────────────────────────────────┐
   │  For each event:                         │
   │  ├─ Call Kafka Producer                  │
   │  ├─ Send to topic                        │
   │  └─ On success:                          │
   │     UPDATE outbox_event                  │
   │     SET sent = true                      │
   │     WHERE id = event.id                  │
   └──────────────────────────────────────────┘
        │
        ▼
   ┌──────────────────────────────────────────┐
   │  Kafka Message Published ✅              │
   │  Consumers receive event                 │
   │  Services process independently          │
   └──────────────────────────────────────────┘

RELIABILITY GUARANTEE:
✅ Order + Event both saved
✅ Or neither saved
✅ No partial state
✅ Outbox = "at-least-once" delivery
```

---

## 5. SERVICE TOPOLOGY

```
┌─────────────────────────────────────────────────────────────┐
│                    API GATEWAY (Port 8080)                   │
│              Routes requests to services                     │
└────┬──────────────────────────────────────────────────────┬──┘
     │                                                       │
     ├─→ /order ────────────────────────────────────────────┤
     ├─→ /product ───────────────────────────────────────────┤
     ├─→ /promotion ──────────────────────────────────────────┤
     ├─→ /search ─────────────────────────────────────────────┤
     ├─→ /review ─────────────────────────────────────────────┤
     ├─→ /notification ──────────────────────────────────────┤
     └─→ /vendor ────────────────────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
        ▼                     ▼                     ▼
     Port 8087            Port 8089            Port 8099
   Order Service       Product Service     Promotion Service
        │                     │                     │
        │ Subscribe to:       │ Subscribe to:       │ Subscribe to:
        │ ├─ stock-result     │ ├─ order-stock      │ ├─ order-created
        │ ├─ order-delivered  │ ├─ promotion-sync   │ ├─ payment-refund
        │ └─ payment-refund   │ └─ product-*        │ └─ flash-sale-*
        │                     │                     │
        │ Publish to:         │ Publish to:         │ Publish to:
        │ ├─ order-created    │ ├─ stock-result     │ ├─ promotion-sync
        │ ├─ order-stock      │ ├─ product-created  │ └─ flash-sale-*
        │ └─ order-issue      │ └─ product-price    │
        │                     │                     │
        ▼                     ▼                     ▼
    PostgreSQL            PostgreSQL            PostgreSQL
   ecommerce_orders   ecommerce_products   ecommerce_promotion


     Port 8088              Port 8091              Port 8086
   Search Service       Review Service        Vendor Service
        │                     │                     │
        │ Subscribe to:       │ Subscribe to:       │ Subscribe to:
        │ ├─ product-*        │ └─ order-*          │ ├─ review-created
        │ └─ promotion-*      │                     │ ├─ review-updated
        │                     │ Publish to:         │ └─ review-deleted
        │ Publish to:         │ ├─ review-created   │
        │ └─ search-*         │ ├─ review-updated   │ Publish to:
        │                     │ └─ review-deleted   │ └─ vendor-events
        │                     │                     │
        ▼                     ▼                     ▼
  Elasticsearch         PostgreSQL              PostgreSQL
   (Inverted Index)   ecommerce_reviews   ecommerce_vendors


     Port 8082              Port 8080
Notification Service    Identity Service
        │                     │
        │ Subscribe to:       │ Subscribe to:
        │ ├─ order-*          │ └─ (events from all)
        │ ├─ review-*         │
        │ └─ notification-*   │ Publish to:
        │                     │ └─ notification-*
        │ Send via:           │
        │ └─ Brevo Email API  │
        │                     │
        ▼                     ▼
    MongoDB              PostgreSQL
   notifications    ecommerce_identity


═════════════════════════════════════════════════════════════
                    CENTRAL HUB: KAFKA
                   (Message Broker)
                   Bootstrap: localhost:9094
         
Topics:
├─ product-created-topic
├─ product-updated-topic
├─ product-deleted-topic
├─ order-stock-topic
├─ stock-result-topic
├─ order-created-topic
├─ flash-sale-purchase-topic
├─ promotion-sync-topic
├─ review-created-topic
├─ review-updated-topic
├─ review-deleted-topic
├─ notification-delivery
└─ order-delivered-topic
```

---

## 6. DATA CONSISTENCY MODEL

```
┌──────────────────────────────────────────────────────────┐
│           EVENTUAL CONSISTENCY (Current)                 │
└──────────────────────────────────────────────────────────┘

Time 0ms:
  Order Service saves order → CONFIRMED status
  
Time 5ms:
  Product Service hasn't consumed yet
  → Stock data might be stale
  → Status might be wrong
  
Time 5000ms (5 seconds):
  OutboxWorker publishes event
  Consumers start processing
  
Time 5100ms:
  Product Service processes
  Stock checked
  Event published
  
Time 5105ms:
  Order Service consumer processes
  Status updated to CONFIRMED/REJECTED
  NOW all services agree ✅

CHARACTERISTIC: Lag of 5-100ms until consistency

═════════════════════════════════════════════════════════════

ALTERNATIVE (Not implemented): STRONG CONSISTENCY

Time 0ms:
  Client calls Order Service (sync)
  Order Service calls Product Service (sync)
  Product Service calls Payment Service (sync)
  All return within 100ms
  
Response sent with all data consistent
  
❌ Disadvantages:
- Blocking calls (slower)
- Service coupling
- Cascading failures
- Complex error handling
  
❌ NOT used in this project
```

---

## 7. FAILURE SCENARIOS

```
┌─────────────────────────────────────────────────────────┐
│  SCENARIO 1: Kafka crashes after order is saved        │
└─────────────────────────────────────────────────────────┘

❌ WITHOUT OUTBOX:
  Time 0: Order saved ✅
  Time 0+: Send to Kafka ❌ (crash)
  Result: Event lost!

✅ WITH OUTBOX:
  Time 0: Order saved + OutboxEvent in DB ✅
  Time 0+: Send to Kafka ❌ (crash)
  Time 5s: OutboxWorker retry ✅
  Time 5s+: Event sent ✅
  Result: Event never lost!


┌─────────────────────────────────────────────────────────┐
│  SCENARIO 2: Consumer crashes after consuming event    │
└─────────────────────────────────────────────────────────┘

Consumer receives event from Kafka
Processes order
Crashes before saving to DB

✅ Solution: Idempotent consumers
  Next retry:
  ├─ Check if already processed
  ├─ Skip if yes
  └─ Continue if no
  
Implementation:
└─ Use idempotencyKey or check DB state


┌─────────────────────────────────────────────────────────┐
│  SCENARIO 3: Service dependency chain issue           │
└─────────────────────────────────────────────────────────┘

Order Service → Product Service → Payment Service
                                      ↓
                                    ❌ CRASH

❌ Synchronous (Request-Response):
  └─ User gets error immediately

✅ Asynchronous (Event-Driven):
  ├─ Order saved successfully ✅
  ├─ Client gets 200 OK
  ├─ Payment crashes later
  ├─ OutboxWorker retries
  ├─ Eventually succeeds
  └─ User doesn't see immediate error


┌─────────────────────────────────────────────────────────┐
│  SCENARIO 4: Out-of-order message delivery            │
└─────────────────────────────────────────────────────────┘

Partition 0: Order#1 → Status UPDATE → Status DELETE

But messages arrive out of order:
① UPDATE Order#1 status
② DELETE Order#1
③ CREATE Order#1

❌ Result: Inconsistent state!

✅ Solution: Use idempotencyKey + timestamps
  └─ Each consumer checks timestamp
  └─ Ignores old updates
```

---

## 8. SUMMARY COMPARISON

```
┌────────────────────────────────────────────────────────────┐
│              ARCHITECTURE PATTERNS                          │
└────────────────────────────────────────────────────────────┘

                    REQUEST-RESPONSE        EVENT-DRIVEN
                    (Not used)              (✅ Current)
                    
Coupling            Tight                   Loose ✅
Scalability         Limited                 High ✅
Latency             Low (sync)              Higher (async)
Complexity          Simple                  Medium
Error Handling      Explicit                Implicit
Consistency         Strong                  Eventual
Per-service         No                      Yes ✅
scaling
Message Loss        Possible                Prevented ✅
Retry Logic         Manual                  Automatic ✅
Team Scaling        Difficult               Easy ✅
Visibility          High                    Lower
Debugging           Easy                    Harder
Dependencies        Many                    Few ✅
Scale to N          Hard                    Easy ✅
services

VERDICT: EVENT-DRIVEN is better for microservices ✅
```

This is the current architecture you have implemented!

