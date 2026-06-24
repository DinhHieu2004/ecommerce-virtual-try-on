agy---
name: ecommerce-thesis-guide
description: Project guide for Ecommerce-thesis. Code structure, coding conventions, Kafka & Redis implementation patterns, and design patterns.
---

# Ecommerce-thesis Development Guide & Patterns

This skill serves as the comprehensive playbook for development within the [Ecommerce-thesis](file:///N:/Ecommerce-thesis) codebase. It outlines the architectural standards, coding conventions, Kafka messaging practices, Redis cache usage, and design patterns to ensure consistency across all microservices.

---

## 📂 Code Structure & Package Conventions

Every microservice in this project follows a strict layered architecture pattern. Refer to [GEMINI.md](file:///N:/Ecommerce-thesis/GEMINI.md) for context.

### 1. Package Layout
The base package is `com.xps.[service_name]`. Within this, the layers are organized as follows:
* `configuration/`: Bean definitions, Spring Security, Feign clients, and custom serialization setups.
* `controller/`: REST controllers exposed to external/internal traffic.
* `service/`: Core business logic interfaces and implementations (`ServiceImpl`).
* `repository/`: Spring Data JPA (PostgreSQL) or MongoDB interfaces.
* `entity/`: Database persistence models.
* `dto/`: Data Transfer Objects. Requests must suffix with `Request` (e.g., `ProductRequest`) and responses with `Response` (e.g., `ProductResponse`).
* `mapper/`: MapStruct mapper interfaces.
* `kafka/`: Subdivided into `producer/`, `listener/` (or `consumer/`), and `dto/` (or `task/`) for async messaging.
* `exception/`: Global Exception Handler and custom AppExceptions.

### 2. General Coding Standards
* **Formatting:** Tab indentation must be used (configured as 4 spaces width in IDE). Code must compile cleanly with Spotless formatting rules.
* **Lombok Conventions:**
  * Use `@RequiredArgsConstructor` combined with `@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)` at the class level to implement constructor injection automatically.
  * Use `@Builder` on DTOs and Entities for clean instantiation.
* **Data Mapping:**
  * All Entity <-> DTO conversions must use **MapStruct**. Manual mapping in services is strictly prohibited.
  * Mappers must be configured with `componentModel = "spring"` as shown in [ProductMapper.java](file:///N:/Ecommerce-thesis/product-service/src/main/java/com/xps/product/mapper/ProductMapper.java):
    ```java
    @Mapper(componentModel = "spring", uses = {BrandMapper.class, CategoryMapper.class})
    public interface ProductMapper { ... }
    ```

---

## ⚡ Kafka Messaging & Integration Patterns

The project utilizes an Event-Driven Architecture (EDA) using Apache Kafka for asynchronous inter-service coordination. The full integration detail can be found in [EVENT_DRIVEN_ARCHITECTURE.md](file:///N:/Ecommerce-thesis/EVENT_DRIVEN_ARCHITECTURE.md) and [KAFKA_REDIS_FEATURES.md](file:///N:/Ecommerce-thesis/KAFKA_REDIS_FEATURES.md).

### 1. Transactional Outbox Pattern
To prevent message loss and maintain atomicity without distributed transaction managers, the system uses the **Transactional Outbox Pattern** in critical paths such as Order and Promotion services:
1. When an event is triggered (e.g., order created), save the business entity (e.g., `Order`) and an `OutboxEvent` in the same PostgreSQL transaction.
2. A background worker, [OutboxWorker.java](file:///N:/Ecommerce-thesis/order-service/src/main/java/com/xps/order/services/OutboxWorker.java), polls the database every 5 seconds for unsent events:
   ```java
   @Scheduled(fixedDelay = 5000)
   public void processOutbox() {
       List<OutboxEvent> events = outboxRepository.findTop20BySentFalseOrderByCreatedAtAsc();
       for (OutboxEvent event : events) {
           event.setSent(true);
           outboxRepository.save(event); // Mark sent in DB
           try {
               outboxEventProducer.publish(event); // Send to Kafka
           } catch (Exception e) {
               log.error("Failed to publish outbox event: " + event.getId());
           }
       }
   }
   ```

### 2. Message Consumer & Idempotency
Because Kafka guarantees *at-least-once delivery*, events may be duplicated. All consumers **must** be idempotent.
* **Pattern:** Track processed event keys in a dedicated PostgreSQL table (e.g., `ProcessedEvent`).
* **Example:** [StockListener.java](file:///N:/Ecommerce-thesis/product-service/src/main/java/com/xps/product/kafka/listener/StockListener.java) check:
  ```java
  @KafkaListener(topics = "${app.kafka.topic.order-stock}", groupId = "${app.kafka.consumer.stock-group}")
  public void handleOrderCreate(OrderEvent event) {
      if (processedEventRepository.existsByOrderId(event.orderId())) {
          return; // Skip duplicate message
      }
      // Process business logic and mark as processed...
  }
  ```

---

## 🔴 Redis Integration & Caching Patterns

Redis is utilized for high-performance operations, caching, and rate limiting to optimize the PostgreSQL databases.

### 1. Atomic Counter Allocation (Flash Sale Stock)
For high-concurrency flows like Flash Sales in the `promotion-service`, database transactions are too slow and prone to locks. The system utilizes Redis atomic operations:
* **Check & Decrement:** Decrement stock atomically via `redisTemplate.opsForValue().increment(key, -qty)`.
* **Rollback Logic (Compensating Actions):** If stock drops below zero or purchase limit is exceeded, increment back to restore.
* Refer to [FlashSaleRedisCacheService.java](file:///N:/Ecommerce-thesis/promotion-service/src/main/java/com/xps/promotion/redis/cache/FlashSaleRedisCacheService.java).

### 2. Cache-Aside Pattern
For read-heavy static data (such as Vendor shop configurations), the service reads from Redis first:
1. Fetch from Redis using `vendor:shop:user:{userId}`.
2. If cache miss, query PostgreSQL database.
3. Save configuration back to Redis cache with a Time-To-Live (TTL) of 7 days.
4. Evict/delete cache immediately when the vendor shop is updated to maintain eventual consistency.

---

## 🎨 Design Patterns Catalog

The codebase employs several design patterns to achieve clean, decoupled, and maintainable services:

| Design Pattern | Where it is Used | File/Code Example |
| :--- | :--- | :--- |
| **Data Mapper Pattern** | Entity and DTO separation using MapStruct to maintain boundary cleanliness. | [ProductMapper.java](file:///N:/Ecommerce-thesis/product-service/src/main/java/com/xps/product/mapper/ProductMapper.java) |
| **Transactional Outbox Pattern** | Ensuring message publishing reliability inside standard DB transactions. | [OutboxWorker.java](file:///N:/Ecommerce-thesis/order-service/src/main/java/com/xps/order/services/OutboxWorker.java) |
| **Choreography Pattern** | Decoupled coordination of workflows where microservices respond autonomously to events. | [EVENT_DRIVEN_ARCHITECTURE.md](file:///N:/Ecommerce-thesis/EVENT_DRIVEN_ARCHITECTURE.md) |
| **Builder Pattern** | Lombok-generated builders for model, DTO, and message creation. | Used throughout all entity & DTO models. |
| **Cache-Aside Pattern** | Querying cache first before falling back to PostgreSQL databases. | Vendor Service shop queries. |
| **Compensating Transaction Pattern** | Rolling back atomic changes in Redis when a synchronous validation fails. | `FlashSaleService.java` Redis stock rollbacks. |

> [!WARNING]
> **No Distributed Saga Framework is configured.** The system uses Choreography Event-Driven messages with eventual consistency. Do not attempt to add heavy state machine orchestrators (like Axon or Temporal) without consulting [SAGA_PATTERN_ANALYSIS.md](file:///N:/Ecommerce-thesis/SAGA_PATTERN_ANALYSIS.md).
