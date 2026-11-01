# Rate limiting cho API local

Restart API Gateway sau khi thay đổi cấu hình. Chỉ request qua cổng 8888 mới được giới hạn; gọi trực tiếp service đích sẽ bỏ qua Gateway.

| Route POST (prefix `/api/v1`) | Key | Burst | Refill |
|---|---|---:|---|
| `/identity/auth/token` | IP + route | 5 lượt | 1 lượt/giây |
| `/identity/users/registration` | IP + route | 3 lượt | 1 lượt/phút |
| `/identity/auth/forgot-password` | IP + route | 2 lượt | 1 lượt/phút |
| `/order/orders`, `/order/orders/checkout` | User ID đã introspect + route | 5 lượt dùng chung | 1 lượt/10 giây |

Forgot-password hiện chỉ có route bảo vệ dự phòng. Identity Service chưa có controller/business flow cho endpoint này. Rate limiting không tự tạo chức năng gửi email/reset password.

Gateway dùng Redis token bucket. `replenishRate` là số token bổ sung mỗi giây; `requestedTokens` là chi phí mỗi request. Ví dụ register có capacity 180, cost 60, refill 1 token/giây: burst 3 request và hồi 1 request/phút. Đây không phải quota cố định 3 request mỗi phút.

Mỗi resolver thêm route ID vào key để login, register và forgot-password không dùng chung bucket. Hai endpoint tạo đơn cố ý nằm trong cùng route để không thể đổi endpoint nhằm né giới hạn. GET order và POST preview không bị giới hạn bởi route này.

User ID của order lấy từ response introspection, không lấy từ header client hoặc chỉ decode JWT chưa xác minh. AuthenticationFilter chạy trước RequestRateLimiter. Thiếu user ID sẽ bị deny bởi empty-key policy mặc định.

IP resolver dùng địa chỉ kết nối thực, bỏ qua X-Forwarded-For do client cung cấp. Phù hợp dev local; cần cấu hình trusted proxy riêng nếu triển khai sau reverse proxy.

## Test an toàn

1. Login: dùng username không tồn tại, gửi nhanh 6 request; request vượt bucket trả 429.
2. Register: dùng payload không hợp lệ (ví dụ `{}`), gửi nhanh 4 request; các request đến backend có thể trả 400, request vượt bucket trả 429. Không dùng payload đăng ký hợp lệ khi test burst vì có thể tạo user/gửi email.
3. Forgot-password: gửi nhanh 3 request. Trước khi có backend implementation, các request qua limiter có thể trả 404/401; request vượt bucket trả 429.
4. Order: dùng token của user dev hợp lệ, body `{}` không hợp lệ; gửi nhanh 6 request tạo đơn. Backend trả lỗi validation, request vượt bucket trả 429. Không dùng payload checkout hợp lệ khi test burst.
5. User khác trên cùng IP phải có bucket order khác. Cùng user với token khác vẫn dùng chung bucket.
6. Sau 60 giây register/forgot-password hồi một lượt, sau 10 giây order hồi một lượt.
7. Kiểm tra các response header `X-RateLimit-Remaining`, `X-RateLimit-Burst-Capacity`, `X-RateLimit-Replenish-Rate`, `X-RateLimit-Requested-Tokens`. Remaining/capacity hiển thị token, không nhất thiết là số request.

Lưu ý Spring Cloud Gateway RedisRateLimiter có hành vi fail-open khi Redis gặp lỗi: API có thể tiếp tục được gọi mà không có giới hạn. Cấu hình này không phải hàng rào duy nhất cho chống abuse hoặc chống tạo đơn trùng; backend vẫn phải có validation, idempotency và kiểm soát transaction.

## Unit test

```powershell
cd api-gateway
.\mvnw.cmd test
```

Test kiểm tra namespace bucket, phân tách user, không tin header giả mạo, thiếu key và luồng truyền user ID sau introspection.
