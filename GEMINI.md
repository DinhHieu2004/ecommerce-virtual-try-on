# Project Context & Agent Instructions

This project is a sophisticated E-commerce platform built on a Microservices architecture, focusing on event-driven communication and distributed consistency.

## Technical Stack

### Backend (Microservices)
- **Runtime:** Java 21 (OpenJDK).
- **Framework:** Spring Boot 3.2.5, Spring Cloud 2023.0.1.
- **Data Access:** Spring Data JPA with **PostgreSQL**.
- **Messaging:** Apache Kafka (spring-kafka) for asynchronous communication.
- **API Clients:** OpenFeign for synchronous inter-service calls.
- **Security:** Spring Security (OAuth2 Resource Server) using JWT.
- **Mapping:** **MapStruct** 1.5.5 (componentModel = "spring") for DTO-Entity conversion.
- **Boilerplate:** Lombok 1.18.30.
- **Quality:** Spotless (tabs, 4 spaces) and JaCoCo for coverage.

### Frontend (web_app)
- **Core:** **React 19** with Vite (SWC).
- **Language:** TypeScript.
- **Styling:** **Tailwind CSS 4.0** (with PostCSS).
- **Routing:** React Router DOM 7.x.
- **State/Context:** React Context API (check `src/context`).
- **I18n:** i18next with react-i18next.
- **Icons:** Lucide React.
- **HTTP Client:** Axios.

## Architecture & Patterns
- **EDA (Event-Driven Architecture):** Core business logic relies on Kafka events (refer to `EVENT_DRIVEN_ARCHITECTURE.md`).
- **Saga Pattern:** Used for cross-service transactions (refer to `SAGA_PATTERN_ANALYSIS.md`).
- **API Gateway:** Centralized routing and security enforcement.

## Microservice Catalog

### 1. Identity Service (`identity-service`)
- **Responsibility:** AuthN/AuthZ, RBAC, User Management.
- **Key Entities:** `User`, `Role`, `Permission`, `InvalidatedToken`.
- **Kafka:** Produces `notification-delivery` events for welcome emails/OTP.
- **Tech Note:** Uses Spring Security OAuth2 + JWT.

### 2. Product Service (`product-service`)
- **Responsibility:** Catalog management, Inventory (Stock) control.
- **Key Entities:** `Product`, `ProductVariant`, `Category`, `Brand`, `ProductAttribute`, `ProductImage`.
- **Kafka:** 
  - Produces: `product-created`, `product-updated`, `product-deleted` (for Search Service), `product-price` (for Order Service).
  - Consumes: `order-stock` (to reserve/deduct stock), `review-created` (to update ratings).
- **Orchestration:** Uses internal Kafka tasks for async processing of images, variants, and shipping data.

### 3. Order Service (`order-service`)
- **Responsibility:** Order lifecycle, Checkout, Complaint/Return management.
- **Key Entities:** `Order`, `OrderItem`, `OrderStatus`, `ReceiverInfo`, `Complaint`, `ReturnRequest`.
- **Kafka:**
  - Produces: `order-stock` (starts stock reservation), `order-issue` (for failures).
  - Consumes: `stock-result`, `payment-completed`, `payment-failed`, `order-delivered`.
- **Pricing:** Mirrors product prices and promotions (`ProductPriceMirror`, `VariantPromotionMirror`) for historical accuracy.

### 4. Payment Service (`payment-service`)
- **Responsibility:** Payment processing and transaction tracking.
- **Key Entities:** `Payment`, `PaymentMethod`, `PaymentStatus`.
- **Kafka:** Produces `payment-completed`, `payment-failed`, `payment-refund-completed`.

### 5. Promotion Service (`promotion-service`)
- **Responsibility:** Discount management, Vouchers, Flash Sales.
- **Key Entities:** `Promotion`, `PromotionItem`, `Voucher`, `FlashSalePurchase`, `SiteWideDiscount`.
- **Kafka:** Produces `promotion-sync` (to update Product/Order services).

### 6. Search Service (`search-service`)
- **Responsibility:** High-performance product search and filtering.
- **Kafka:** Consumes `product-created/updated/deleted` to keep the search index in sync.
- **Tech Note:** Likely backed by Elasticsearch or similar (check `application.yml`).

### 7. Notification Service (`notification-service`)
- **Responsibility:** Delivery of emails, SMS, and in-app notifications.
- **Kafka:** Consumes `notification-delivery` and various order/payment events.

### 8. Support Services
- **Cart Service:** Redis-backed temporary storage for user carts (`Cart`, `CartItem`).
- **File Service:** Management of media uploads (`FileMgmt`).
- **Vendor Service:** Shop profiles and vendor-specific settings (`Shop`).
- **Chat Service:** Real-time communication between buyers and sellers.

## Coding Standards & Conventions

### Backend (Spring Boot)
- **Base Package:** `com.xps.[service_name]`
- **Layered Structure:**
  - `configuration/`: Bean definitions and infrastructure config.
  - `controller/`: REST endpoints.
  - `service/`: Business logic interfaces and implementations.
  - `repository/`: Spring Data JPA repositories.
  - `entity/`: JPA entities.
  - `dto/`: Request/Response objects (Request, Response suffix preferred).
  - `mapper/`: MapStruct interfaces.
  - `exception/`: Global and custom exceptions.
  - `kafka/`: Producers and Consumers.
- **Mapping:** Always use MapStruct for Entity <-> DTO conversion. Avoid manual mapping in services.
- **Formatting:** Respect Spotless configuration (use tabs for indentation).

### Frontend (React)
- **Structure:**
  - `features/`: Domain-specific logic (e.g., `cart`, `products`).
  - `shared/`: Reusable components and hooks.
  - `pages/`: Route-level components.
  - `context/`: Global state management.
- **Naming:** PascalCase for components, camelCase for hooks and functions.

## Agent Guidelines
1. **Consistency:** Match the established package structure and naming conventions.
2. **Tools:** Use Maven for backend builds (`mvnw`) and npm for frontend.
3. **Environment:** Infrastructure (Kafka, Postgres, Redis) is managed via `docker-compose.yml`.
4. **Validation:** Before finishing a task, ensure code follows the Spotless format and check for potential MapStruct compilation errors.

---
*Last Updated: June 10, 2026*
