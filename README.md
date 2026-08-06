# E-commerce Thesis

Hệ thống thương mại điện tử theo kiến trúc microservices, gồm các dịch vụ backend Spring Boot, các ứng dụng web Buyer/Seller/Admin và hạ tầng PostgreSQL, MongoDB, Redis, Neo4j, Elasticsearch, Kafka.

Tài liệu này hướng dẫn chạy toàn bộ hệ thống trên máy cục bộ sau khi clone mã nguồn.

Hướng dẫn sử dụng cho người mua: [Hướng dẫn mua hàng](docs/HUONG_DAN_MUA_HANG.md).

## Tổng quan hệ thống

Đây là nền tảng thương mại điện tử hỗ trợ ba nhóm người dùng: **người mua** tìm kiếm và mua sản phẩm, **người bán** vận hành cửa hàng, và **quản trị viên** kiểm soát nội dung cùng hoạt động của toàn sàn. Ngoài các chức năng mua bán cơ bản, hệ thống còn có khuyến mãi/flash sale, chat thời gian thực, thông báo, gợi ý bằng AI và tính năng **Virtual Try-On** để thử sản phẩm trực quan.

Về mặt trải nghiệm, có thể hình dung hệ thống như một sàn thương mại điện tử được tách thành ba cổng làm việc:

| Cổng ứng dụng | Người dùng chính | Mục đích |
| --- | --- | --- |
| **Buyer Web** | Khách, người mua | Khám phá sản phẩm/cửa hàng, tìm kiếm, giỏ hàng, đặt hàng, thanh toán, theo dõi đơn, đánh giá, chat và thử đồ ảo. |
| **Seller Web** | Người bán | Quản lý cửa hàng, sản phẩm, đơn hàng, yêu cầu trả hàng và các chương trình marketing. |
| **Admin Web** | Quản trị viên | Quản trị tài khoản, vai trò, cửa hàng, danh mục, nội dung hiển thị, đơn hàng, khiếu nại và marketing. |

Sơ đồ use case đầy đủ: [xem sơ đồ tổng quan](docs/use-case/README.md).

## Bản đồ kiến trúc

Hệ thống sử dụng kiến trúc **microservices**. Mỗi service chịu trách nhiệm cho một miền nghiệp vụ và sở hữu dữ liệu của chính nó; không có một cơ sở dữ liệu dùng chung cho toàn bộ ứng dụng. Cách tách này giúp các phần như đơn hàng, sản phẩm hay chat có thể phát triển và mở rộng tương đối độc lập.

```mermaid
flowchart TB
    U[Người mua / Người bán / Quản trị viên]
    W[Buyer Web · Seller Web · Admin Web]
    G[API Gateway\nĐiểm vào API duy nhất]
    S[Nhóm microservice\nIdentity · Profile · Product · Vendor · Cart · Order · Payment\nMarketing · Search · File · Chat · Notification]
    D[(PostgreSQL · MongoDB · Neo4j\nRedis · Elasticsearch)]
    K[(Kafka\nEvent bus)]
    X[VNPay · Virtual Try-On API\nOpenRouter · Brevo]

    U --> W --> G --> S
    S --> D
    S <--> K
    S <--> X
```

Luồng gọi trực tiếp đi theo chiều **web → API Gateway → service phù hợp**. Gateway là cổng công khai duy nhất cho backend: định tuyến request, chuyển tiếp thông tin xác thực và tránh để frontend phải biết địa chỉ nội bộ của từng service. Khi một thao tác cần phản hồi ngay, các service giao tiếp qua REST/Feign. Khi cần thông báo thay đổi cho nhiều thành phần mà không cần chờ xử lý xong, chúng phát sự kiện qua Kafka.

Sơ đồ kiến trúc chi tiết (kèm các kho dữ liệu và tích hợp ngoài): [xem tại đây](docs/architecture/README.md).

### Các service và trách nhiệm

| Nhóm nghiệp vụ | Service | Trách nhiệm chính |
| --- | --- | --- |
| Danh tính và người dùng | `identity-service`, `profile-service` | Đăng ký/đăng nhập, JWT, phân quyền RBAC, hồ sơ người dùng, địa chỉ và quan hệ theo dõi. |
| Sản phẩm và cửa hàng | `product-service`, `vendor-service`, `file-service` | Danh mục, sản phẩm, đánh giá; thông tin cửa hàng; tải lên và cung cấp ảnh/tệp. |
| Mua hàng | `cart-service`, `order-service`, `payment-service` | Giỏ hàng, tạo và quản lý đơn, xử lý thanh toán và các trạng thái liên quan. |
| Khám phá và marketing | `search-service`, `marketing-service` | Lập chỉ mục/tìm kiếm sản phẩm, voucher, flash sale, bộ sưu tập và nội dung marketing. |
| Tương tác | `chat-service`, `notification-service` | Chat người dùng và trợ lý AI; thông báo trong ứng dụng, banner và email. |

### Vai trò của từng lớp hạ tầng

| Thành phần | Được dùng để |
| --- | --- |
| **PostgreSQL** | Lưu dữ liệu giao dịch có cấu trúc: tài khoản, sản phẩm, cửa hàng, giỏ hàng, đơn hàng, thanh toán và marketing. |
| **MongoDB** | Lưu dữ liệu linh hoạt như hội thoại chat, thông báo và metadata tệp. |
| **Neo4j** | Mô hình hóa hồ sơ và các quan hệ theo dõi bằng đồ thị. |
| **Redis** | Cache và dữ liệu cần truy cập nhanh, đặc biệt hữu ích cho các tình huống tải cao như flash sale. |
| **Elasticsearch** | Chỉ mục tìm kiếm để truy vấn sản phẩm nhanh và linh hoạt hơn dữ liệu giao dịch gốc. |
| **Kafka** | Kênh phát/nhận sự kiện giữa các service; hỗ trợ xử lý bất đồng bộ và giảm phụ thuộc trực tiếp. |

### Đồng bộ và bất đồng bộ: khi nào dùng gì?

- **Đồng bộ (REST/Feign):** dùng khi service gọi cần kết quả ngay, chẳng hạn kiểm tra thông tin sản phẩm hoặc lấy dữ liệu hồ sơ để hoàn thiện phản hồi cho người dùng.
- **Bất đồng bộ (Kafka):** dùng khi một thay đổi cần được các service khác biết nhưng không nên làm chậm request gốc, ví dụ cập nhật chỉ mục tìm kiếm, gửi thông báo hoặc đồng bộ dữ liệu marketing.
- **Nhất quán cuối cùng:** các dữ liệu được đồng bộ bằng sự kiện có thể cập nhật sau thao tác gốc một khoảng ngắn. Vì vậy dữ liệu nghiệp vụ chính vẫn được ghi ở service sở hữu nó, còn cache và chỉ mục tìm kiếm là các bản phục vụ truy vấn nhanh.

## Các luồng nghiệp vụ tiêu biểu

### 1. Từ đăng nhập đến gọi API

1. Người dùng đăng nhập trên một trong ba ứng dụng web.
2. `identity-service` xác thực tài khoản và cấp JWT chứa thông tin định danh/quyền.
3. Frontend gửi JWT theo các request tiếp theo đến API Gateway.
4. Gateway kiểm tra/chuyển tiếp thông tin xác thực, sau đó định tuyến request đến service nghiệp vụ.
5. Service nghiệp vụ chỉ thực hiện các thao tác mà vai trò của người dùng được phép thực hiện.

### 2. Khám phá và tìm kiếm sản phẩm

1. Người mua duyệt danh mục, trang sản phẩm hoặc nhập từ khóa từ Buyer Web.
2. Request đi qua Gateway đến `product-service`, `vendor-service` hoặc `search-service` tùy nhu cầu.
3. `search-service` truy vấn Elasticsearch để trả kết quả nhanh; dữ liệu chi tiết như giá, tồn kho và cửa hàng vẫn thuộc các service nghiệp vụ tương ứng.
4. Khi sản phẩm thay đổi, các sự kiện liên quan giúp cập nhật read model/chỉ mục tìm kiếm theo cơ chế bất đồng bộ.

### 3. Đặt hàng và thanh toán

1. Người mua thêm sản phẩm vào giỏ; `cart-service` quản lý các mục trong giỏ.
2. Khi checkout, `order-service` tạo đơn và phối hợp lấy các thông tin cần thiết như sản phẩm, cửa hàng, khuyến mãi và thanh toán.
3. Nếu chọn thanh toán trực tuyến, `payment-service` tích hợp với VNPay và cập nhật kết quả thanh toán cho đơn hàng.
4. Các thay đổi trạng thái đơn hàng được phát thành sự kiện để những thành phần liên quan có thể cập nhật thông báo, thống kê hoặc dữ liệu phụ trợ.

### 4. Tính năng mở rộng

- **Virtual Try-On:** ảnh/tệp do `file-service` quản lý; `product-service` điều phối nghiệp vụ sản phẩm và gọi dịch vụ thử đồ ảo bên ngoài khi được cấu hình.
- **Chat và AI:** `chat-service` lưu hội thoại, hỗ trợ chat giữa người dùng và có thể gọi OpenRouter cho trợ lý AI khi có khóa API.
- **Thông báo:** `notification-service` tiếp nhận các sự kiện cần thông báo, lưu thông báo trong hệ thống và có thể gửi email qua Brevo.

Các sơ đồ tuần tự cho đăng nhập, tạo sản phẩm, checkout, Virtual Try-On, chat AI và các luồng khác: [xem thư mục sơ đồ tuần tự](docs/sequence-diagrams/README.md).

## Cấu trúc mã nguồn nhanh

| Thư mục | Nội dung |
| --- | --- |
| `web_app/buyer`, `web_app/seller`, `web_app/admin` | Ba ứng dụng frontend React theo từng vai trò. |
| `*-service` | Các microservice backend Spring Boot, tách theo miền nghiệp vụ. |
| `api-gateway` | Cổng API và lớp định tuyến vào các service nội bộ. |
| `docker` | Dockerfile và script khởi tạo hạ tầng local. |
| `docs` | Tài liệu use case, kiến trúc, ERD, class diagram và sequence diagram. |
| `docker-compose.yml` | Khai báo để chạy toàn bộ frontend, backend và hạ tầng bằng Docker Compose. |

## Yêu cầu

- [Git](https://git-scm.com/downloads)
- Docker Desktop (Windows/macOS) hoặc Docker Engine kèm Docker Compose plugin (Linux)
- Docker đang chạy và có ít nhất 8 GB RAM khả dụng cho Docker
- Các cổng `5173`, `5174`, `5176`, `5432`, `6379`, `7474`, `7687`, `8085`, `8888`, `9094`, `9200` chưa được ứng dụng khác sử dụng

Không cần cài Java, Maven, Node.js hay các cơ sở dữ liệu riêng: chúng đã được đóng gói trong các container Docker.

## Cài đặt và khởi chạy

1. Clone dự án và chuyển vào thư mục vừa tải:

   ```bash
   git clone https://github.com/DinhHieu2004/E-commerce-thesis.git
   cd E-commerce-thesis
   ```

2. Tạo tệp cấu hình môi trường từ mẫu.

   Trên Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

   Trên macOS/Linux/Git Bash:

   ```bash
   cp .env.example .env
   ```

   Có thể mở `.env` để thay đổi mật khẩu cơ sở dữ liệu hoặc thêm khóa tích hợp bên thứ ba. Không đưa tệp `.env` lên Git.

3. Xây dựng và khởi động toàn bộ hệ thống:

   ```bash
   docker compose up --build -d
   ```

   Lần chạy đầu tiên sẽ tải các Docker image và build toàn bộ dịch vụ nên có thể mất vài phút. Kiểm tra trạng thái bằng:

   ```bash
   docker compose ps
   ```

   Khi các container đã chạy, mở các địa chỉ sau:

   | Thành phần | Địa chỉ |
   | --- | --- |
   | Trang người mua | http://localhost:5173 |
   | Trang người bán | http://localhost:5174 |
   | Trang quản trị | http://localhost:5176 |
   | API Gateway | http://localhost:8888/api/v1 |
   | Neo4j Browser | http://localhost:7474 |
   | Elasticsearch | http://localhost:9200 |

## Tài khoản quản trị mặc định

Khi `identity-service` khởi tạo lần đầu, hệ thống tạo các tài khoản sau:

| Tài khoản | Mật khẩu | Vai trò |
| --- | --- | --- |
| `admin` | `admin` | Quản trị viên toàn quyền |
| `super_admin` | `admin123` | Siêu quản trị viên |
| `product_admin` | `admin123` | Quản trị sản phẩm |
| `order_admin` | `admin123` | Quản trị đơn hàng |
| `user_admin` | `admin123` | Quản trị người dùng |
| `shop_admin` | `admin123` | Quản trị cửa hàng |
| `support_admin` | `admin123` | Hỗ trợ khách hàng |
| `marketing_admin` | `admin123` | Quản trị marketing |

Các tài khoản này chỉ dành cho môi trường phát triển. Hãy đổi mật khẩu trước khi triển khai hoặc chia sẻ hệ thống.

## Vận hành thường dùng

```bash
# Xem log của toàn bộ hệ thống
docker compose logs -f

# Xem log của một dịch vụ, ví dụ API Gateway
docker compose logs -f api-gateway

# Khởi động lại sau khi đã dừng
docker compose up -d

# Dừng container nhưng giữ lại dữ liệu database
docker compose down

# Dừng và xóa toàn bộ dữ liệu local (PostgreSQL, MongoDB, Redis, ...)
docker compose down -v
```

> Lệnh `docker compose down -v` xóa dữ liệu cục bộ không thể khôi phục. Dùng lệnh này khi cần làm mới hoàn toàn môi trường hoặc sau khi thay đổi script khởi tạo database tại `docker/postgres/init-databases.sql`.

## Cấu hình tích hợp tùy chọn

Các chức năng sau chỉ hoạt động khi điền khóa tương ứng trong `.env`:

| Biến môi trường | Chức năng |
| --- | --- |
| `OPENROUTER_API_KEY` | Trợ lý AI/chat |
| `OPENROUTER_MODEL` | Mô hình OpenRouter sử dụng cho chat |
| `BREVO_API_KEY` | Gửi email qua Brevo |
| `VNPAY_TMN_CODE` và `VNPAY_HASH_SECRET` | Thanh toán VNPay |

Sau khi thay đổi `.env`, áp dụng cấu hình mới bằng:

```bash
docker compose up -d
```

## Khắc phục sự cố

### Docker chưa hoạt động

Nếu lệnh `docker compose` báo không kết nối được Docker daemon, hãy mở Docker Desktop và chờ trạng thái Docker Engine là **Running**, rồi chạy lại lệnh khởi động.

### Cổng đã được sử dụng

Nếu Docker báo lỗi `port is already allocated`, hãy dừng ứng dụng đang chiếm cổng đó hoặc đổi phần bên trái của khai báo `ports` trong `docker-compose.yml`. Ví dụ, đổi `"5173:80"` thành `"5175:80"` thì trang Buyer sẽ được truy cập tại `http://localhost:5175`.

### Dịch vụ chưa sẵn sàng

Các dịch vụ phụ thuộc vào database và Kafka nên có thể cần thêm thời gian sau khi container bắt đầu. Kiểm tra log dịch vụ gặp lỗi:

```bash
docker compose logs -f <ten-dich-vu>
```

Ví dụ: `docker compose logs -f identity-service`.

### Cần làm mới dữ liệu

```bash
docker compose down -v
docker compose up --build -d
```

Lưu ý: thao tác này xóa toàn bộ dữ liệu local và tạo lại các tài khoản mặc định.
