# Chạy hệ thống bằng Docker Compose

## Yêu cầu

- Docker Desktop (Windows/macOS) hoặc Docker Engine kèm Compose plugin (Linux)
- Tối thiểu khoảng 8 GB RAM trống cho toàn bộ hệ thống

## Khởi chạy

```bash
cp .env.example .env
docker compose up --build -d
docker compose ps
```

Trên PowerShell, dùng `Copy-Item .env.example .env` thay cho lệnh `cp`.

Sau khi các container khởi động:

- Buyer: <http://localhost:5173>
- Seller: <http://localhost:5174>
- Admin: <http://localhost:5176>
- API Gateway: <http://localhost:8888/api/v1>
- Neo4j Browser: <http://localhost:7474>
- Elasticsearch: <http://localhost:9200>

OpenRouter, Brevo và VNPay là tích hợp tùy chọn. Điền khóa tương ứng trong `.env` nếu cần dùng các chức năng đó. Không commit file `.env`.

## Vận hành

```bash
# Xem log của toàn hệ thống
docker compose logs -f

# Xem log một service
docker compose logs -f api-gateway

# Dừng nhưng giữ dữ liệu
docker compose down

# Dừng và xóa toàn bộ database/volume
docker compose down -v
```

Các database PostgreSQL được tạo tự động ở lần chạy volume đầu tiên. Nếu thay đổi script `docker/postgres/init-databases.sql` sau khi đã chạy, cần chủ động tạo database mới hoặc xóa volume bằng `docker compose down -v` để chạy lại bước khởi tạo.
