# Danh Sách Các Tính Năng Dùng Kafka và Redis

## I. KAFKA FEATURES

### 1. PRODUCT-SERVICE (Port 8089)
**Kafka Topics:**
- `product-creation-start-topic` - Khởi tạo quá trình tạo sản phẩm
- `product-created-topic` - Sản phẩm được tạo thành công
- `product-updated-topic` - Sản phẩm được cập nhật
- `product-deleted-topic` - Sản phẩm bị xóa
- `product-images` - Hình ảnh sản phẩm
- `product-shipping` - Thông tin vận chuyển sản phẩm
- `product-variants` - Biến thể sản phẩm
- `product-price-topic` - Giá sản phẩm
- `promotion-sync-topic` - Đồng bộ khuyến mãi
- `order-stock-topic` - Kiểm tra kho từ đơn hàng
- `stock-result-topic` - Kết quả kiểm tra kho
- `review-created-topic` - Review/đánh giá được tạo
- `review-updated-topic` - Review/đánh giá được cập nhật
- `review-deleted-topic` - Review/đánh giá bị xóa

**Producers:**
- `ProductCreationTaskProducer` - Phát hành sự kiện tạo sản phẩm
- `ProductImageTaskProducer` - Phát hành sự kiện xử lý hình ảnh
- `ProductVariantTaskProducer` - Phát hành sự kiện biến thể sản phẩm
- `ProductShippingTaskProducer` - Phát hành sự kiện vận chuyển
- `ProductSearchEventProducer` - Phát hành sự kiện tìm kiếm
- `ProductPriceProducer` - Phát hành sự kiện giá sản phẩm
- `StockResultProducer` - Phát hành kết quả kiểm tra kho

**Tính năng:**
- Xử lý hình ảnh sản phẩm (ImageTask)
- Xử lý biến thể sản phẩm (VariantTask)
- Xử lý vận chuyển (ShippingTask)
- Xử lý thuộc tính sản phẩm (AttributeTask)
- Đồng bộ giá với các service khác
- Quản lý kho (stock management)

---

### 2. SEARCH-SERVICE (Port 8088)
**Kafka Topics:**
- `product-created-topic` - Consumer
- `product-updated-topic` - Consumer
- `product-deleted-topic` - Consumer

**Consumers:**
- `ProductEventConsumer` - Tiêu thụ sự kiện sản phẩm (group: search-service-group)

**Tính năng:**
- Đồng bộ Elasticsearch khi sản phẩm được tạo
- Cập nhật Elasticsearch khi sản phẩm thay đổi
- Xóa khỏi Elasticsearch khi sản phẩm bị xóa
- Real-time search index synchronization

---

### 3. ORDER-SERVICE (Port 8087)
**Kafka Topics:**
- `order-stock-topic` - Kiểm tra kho
- `stock-result-topic` - Kết quả kho
- `product-price-topic` - Giá sản phẩm
- `promotion-sync-topic` - Khuyến mãi
- `order-issue-topic` - Sự cố đơn hàng
- `order-delivered-topic` - Đơn hàng đã giao
- `payment-refund-completed-topic` - Hoàn tiền thành công

**Consumers:**
- `StockResultConsumer` - Tiêu thụ kết quả kiểm tra kho (group: order-group)
- `ProductPriceConsumer` - Tiêu thụ cập nhật giá (group: order-service-group)
- `PromotionSyncConsumer` - Tiêu thụ đồng bộ khuyến mãi (group: order-promotion-sync-group)
- `OrderDeliveredConsumer` - Tiêu thụ sự kiện giao hàng (group: order-workflow-group)
- `PaymentRefundCompletedConsumer` - Tiêu thụ sự kiện hoàn tiền

**Producers:**
- `OutboxEventProducer` - Phát hành sự kiện outbox

**Tính năng:**
- Xác nhận/từ chối đơn hàng dựa trên kho
- Cập nhật giá sản phẩm trong đơn hàng
- Đồng bộ khuyến mãi
- Theo dõi trạng thái giao hàng
- Xử lý hoàn tiền

---

### 4. PROMOTION-SERVICE (Port 8099)
**Kafka Topics:**
- `flash-sale-purchase-topic` - Mua flash sale
- `promotion-sync-topic` - Đồng bộ khuyến mãi

**Consumers:**
- `FlashSalePurchaseConsumer` - Tiêu thụ sự kiện mua flash sale (group: promotion-service-group)

**Producers:**
- `PromotionOutboxEventProducer` - Phát hành sự kiện khuyến mãi
- `FlashSalePurchaseProducer` - Phát hành sự kiện mua flash sale

**Tính năng:**
- Xử lý mua flash sale
- Cập nhật số lượng đã bán
- Đồng bộ khuyến mãi với các service
- Outbox pattern cho độ tin cậy

---

### 5. REVIEW-SERVICE (Port 8091)
**Kafka Topics:**
- `review-created-topic` - Producer
- `review-updated-topic` - Producer
- `review-deleted-topic` - Producer

**Producers:**
- `ReviewEventProducer` - Phát hành sự kiện review

**Tính năng:**
- Phát hành sự kiện khi review được tạo
- Phát hành sự kiện khi review được cập nhật
- Phát hành sự kiện khi review bị xóa
- Các service khác lắng nghe để cập nhật

---

### 6. NOTIFICATION-SERVICE (Port 8082)
**Kafka Topics:**
- `notification-delivery` - Gửi thông báo

**Consumers:**
- `NotificationDeliveryConsumer` - Tiêu thụ sự kiện thông báo (group: notification-group)

**Tính năng:**
- Tiêu thụ các sự kiện từ các service khác
- Gửi email thông báo via Brevo API
- Xử lý giao hàng thông báo

---

### 7. IDENTITY-SERVICE (Port 8080)
**Kafka Topics:**
- `notification-delivery` - Gửi thông báo

**Producers:**
- `NotificationProducer` - Phát hành sự kiện thông báo

**Tính năng:**
- Phát hành sự kiện thông báo (ví dụ: reset password, xác minh email)

---

### 8. VENDOR-SERVICE (Port 8086)
**Kafka Topics:**
- `review-created-topic` - Đánh giá được tạo
- `review-updated-topic` - Đánh giá được cập nhật
- `review-deleted-topic` - Đánh giá bị xóa

**Consumers:**
- `ReviewRatingListener` - Tiêu thụ sự kiện review

**Tính năng:**
- Cập nhật đánh giá shop khi có review mới
- Cập nhật đánh giá shop khi review thay đổi
- Cập nhật đánh giá shop khi review bị xóa
- Tính toán đánh giá trung bình cho shop

---

### Kafka Configuration
- **Bootstrap Server:** localhost:9094
- **Message Format:** JSON
- **Serialization:** StringSerializer cho key, JsonSerializer cho value
- **Type Mapping:** Hỗ trợ các loại task khác nhau (AttributeTask, ImageTask, VariantTask, ShippingTask)

---

## II. REDIS FEATURES

### 1. PROMOTION-SERVICE (Port 8099)
**Redis Host:** localhost:6379 (Port 6379), Timeout: 2000ms

**Redis Cache Service:**
- `FlashSaleRedisCacheService` - Quản lý cache flash sale

**Cache Keys:**
- `flash_sale_stock:{promotionItemId}` - Lưu trữ kho hàng flash sale
- `user_buy_count:{userId}:{promotionItemId}` - Lưu trữ số lượng người dùng mua

**Tính năng:**
- Quản lý kho flash sale với TTL (time-to-live)
- Theo dõi số lượng mua của người dùng trong flash sale
- Tăng/giảm số lượng kho
- Kiểm tra tồn tại kho flash sale
- Tính toán còn lại với độ nguyên tử (atomic operations)

**Use Case:**
- Xử lý đơn hàng flash sale hiệu quả (high-performance)
- Tránh over-selling (bán quá hàng tồn kho)
- Giới hạn số lượng mua cho mỗi người dùng

---

### 2. ORDER-SERVICE (Port 8087)
**Redis Host:** localhost:6379 (Port 6379), Timeout: 2000ms

**Tính năng:**
- Cấu hình Redis (RedisConfig)
- Có khả năng lưu trữ cache cho dữ liệu đơn hàng

---

### 3. CART-SERVICE (Port 8090)
**Redis Host:** localhost:6379 (Port 6379), Timeout: 2000ms

**Tính năng:**
- Cấu hình Redis (RedisConfig)
- Có khả năng lưu trữ cache cho dữ liệu giỏ hàng

---

### 4. VENDOR-SERVICE (Port 8086)
**Redis Template:** StringRedisTemplate

**Cache Keys:**
- `vendor:shop:user:{userId}` - Lưu trữ shop ID của người bán

**Tính năng:**
- Lưu trữ trong bộ nhớ cache thông tin shop của người bán
- TTL: 7 ngày (SHOP_CACHE_TTL = Duration.ofDays(7))
- Tìm kiếm shop từ cache trước khi truy vấn database
- Xóa cache khi shop bị cập nhật
- Cải thiện hiệu suất truy vấn thông tin shop

**Use Case:**
- Tối ưu hóa truy vấn thông tin shop của người bán
- Giảm tải cho PostgreSQL database
- Tăng tốc độ phản hồi API

---

## III. TÓMI LẠI CÁC TÍNH NĂNG CHÍNH

### Kafka Use Cases:
1. **Event-Driven Architecture** - Giao tiếp giữa các microservices
2. **Product Management** - Tạo, cập nhật, xóa sản phẩm
3. **Inventory Management** - Kiểm tra và quản lý kho hàng
4. **Search Indexing** - Đồng bộ Elasticsearch
5. **Review System** - Xử lý đánh giá và cập nhật rating shop
6. **Notification System** - Gửi thông báo email
7. **Flash Sale** - Xử lý mua flash sale
8. **Order Processing** - Xử lý quy trình đơn hàng
9. **Price Synchronization** - Đồng bộ giá
10. **Payment & Refund** - Xử lý thanh toán và hoàn tiền

### Redis Use Cases:
1. **High-Performance Inventory** - Lưu kho flash sale
2. **User Quota Tracking** - Theo dõi số lượng mua của người dùng
3. **Shop Information Cache** - Cache thông tin shop
4. **Distributed Locking** - Ngăn chặn race condition
5. **Session Management** - Quản lý phiên người dùng
6. **Rate Limiting** - Giới hạn tỷ lệ yêu cầu
7. **Atomic Operations** - Tăng/giảm số đếm một cách an toàn

---

## IV. THỐNG KÊ TỔNG HỢP

| Component | Kafka Topics | Consumers | Producers | Redis |
|-----------|-------------|-----------|-----------|-------|
| Product Service | 13+ | ❌ | 7 | ❌ |
| Search Service | 3 | 1 | ❌ | ❌ |
| Order Service | 7 | 5 | 1 | ✅ |
| Promotion Service | 2 | 1 | 2 | ✅ |
| Review Service | 3 | ❌ | 1 | ❌ |
| Notification Service | 1 | 1 | ❌ | ❌ |
| Identity Service | 1 | ❌ | 1 | ❌ |
| Vendor Service | 3 | 1 | ❌ | ✅ |
| Chat Service | ❌ | ❌ | ❌ | ❌ |
| Profile Service | ❌ | ❌ | ❌ | ❌ |
| File Service | ❌ | ❌ | ❌ | ❌ |
| API Gateway | ❌ | ❌ | ❌ | ❌ |

**Tổng cộng:**
- **Kafka Topics:** 40+ topics
- **Consumers:** 9 consumers
- **Producers:** 12 producers
- **Services dùng Kafka:** 8/12
- **Services dùng Redis:** 3/12

