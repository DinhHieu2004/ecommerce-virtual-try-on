# Search Service - Giải thích chi tiết

Tài liệu này giải thích `search-service` theo cách dễ hiểu cho người mới:

- Service này làm gì trong hệ thống.
- Elasticsearch hoạt động thế nào.
- Từng package, từng class chính có vai trò gì.
- Dữ liệu đi từ đâu đến đâu khi người dùng tìm kiếm hoặc khi hệ thống cập nhật chỉ mục.

---

## 1. Search service là gì?

`search-service` là dịch vụ chuyên trách việc **tìm kiếm** trong hệ thống thương mại điện tử.

Nó không phải nơi lưu dữ liệu gốc của sản phẩm hoặc shop. Thay vào đó, nó nhận dữ liệu từ các service khác, sau đó:

- Lưu một bản sao dữ liệu đã tối ưu vào **Elasticsearch**.
- Dùng Elasticsearch để tìm kiếm nhanh theo từ khóa.
- Hỗ trợ lọc theo brand, location, price, rating, thuộc tính động.
- Trả về dữ liệu search-friendly cho frontend.

Nói ngắn gọn:

- `product-service` / `vendor-service` là nơi giữ dữ liệu gốc.
- `search-service` là nơi giữ dữ liệu đã được **chuẩn bị riêng cho tìm kiếm**.

Điều này rất quan trọng vì search trong ứng dụng thương mại điện tử thường cần:

- Tìm nhanh.
- Lọc nhiều điều kiện.
- Có facet/filter suggestions.
- Có thống kê min/max giá, rating.
- Không phụ thuộc vào join kiểu database quan hệ.

---

## 2. Elasticsearch trong project này hoạt động như thế nào?

### 2.1. Elasticsearch là gì?

Elasticsearch là một search engine lưu dữ liệu dưới dạng **document** trong **index**.

Bạn có thể hiểu đơn giản:

- **Index**: giống như một bảng logic dùng cho tìm kiếm.
- **Document**: một bản ghi JSON được lưu trong index.
- **Field mapping**: định nghĩa kiểu của từng field để Elasticsearch biết cách lưu và tìm.

Ví dụ:

- Index `products` chứa document sản phẩm.
- Index `shops` chứa document shop.

### 2.2. Vì sao Elasticsearch phù hợp cho search?

Elasticsearch mạnh ở:

- Full-text search.
- Tìm gần đúng.
- Tìm theo nhiều field cùng lúc.
- Filter nhanh theo exact value.
- Aggregation để lấy thống kê hoặc danh sách filter.

Trong search service này, Elasticsearch được dùng cho 3 việc chính:

1. Tìm sản phẩm theo từ khóa và bộ lọc.
2. Tìm shop theo từ khóa.
3. Tạo dữ liệu facet/filter và thống kê giá, rating.

### 2.3. Cách Elasticsearch khác database thường

Trong database quan hệ, bạn thường query bằng SQL và join nhiều bảng.

Trong Elasticsearch:

- Dữ liệu thường được **denormalize**.
- Một document chứa đủ dữ liệu cần cho search.
- Không ưu tiên join.
- Tối ưu cho đọc và tìm kiếm.

Ở project này, `ProductDocument` và `ShopDocument` đã chứa sẵn dữ liệu tổng hợp để search nhanh.

---

## 3. Luồng hoạt động tổng quát

### 3.1. Khi có sản phẩm mới hoặc cập nhật

1. Product service phát Kafka event.
2. `ProductEventConsumer` trong search-service nhận event.
3. `SearchIndexService` gọi REST sang `product-service` để lấy chi tiết sản phẩm.
4. Service build `ProductDocument`.
5. Lưu vào index `products`.
6. Rebuild lại profile của shop và lưu vào index `shops`.

### 3.2. Khi có sản phẩm bị xóa

1. Kafka event xóa sản phẩm được gửi.
2. `SearchIndexService` xóa document trong `products`.
3. Rebuild lại shop profile.
4. Nếu shop không còn sản phẩm nào, xóa luôn document shop trong `shops`.

### 3.3. Khi người dùng search

1. Frontend gọi API `/search`, `/search/products`, hoặc `/search/shops`.
2. `SearchController` chuyển request thành `ProductSearchCriteria`.
3. `SearchQueryService` gọi repository Elasticsearch.
4. Repository tạo `NativeQuery` với `bool`, `multiMatch`, `filter`, `aggregations`.
5. Elasticsearch trả về hits và aggregation.
6. `SearchQueryService` map kết quả ra response DTO.

### 3.4. Khi cần đồng bộ lại toàn bộ index

1. Gọi `POST /search/reindex`.
2. `SearchReindexService` xóa toàn bộ document cũ.
3. Service phân trang qua `product-service`.
4. Với mỗi sản phẩm, tải chi tiết đầy đủ rồi index lại.
5. Rebuild lại toàn bộ shop profile.

---

## 4. Kiến trúc package

Phần này giải thích từng package và vai trò của nó.

### 4.1. `com.xps.search`

Đây là package gốc của ứng dụng.

#### `SearchServiceApplication`

Class khởi động Spring Boot.

Điểm đáng chú ý:

- `@SpringBootApplication(exclude = {DataSourceAutoConfiguration.class, HibernateJpaAutoConfiguration.class})`
- `@EnableKafka`

Ý nghĩa:

- Ứng dụng **không dùng** database quan hệ/JPA ở runtime.
- Chỉ bật Kafka consumer.

Nói cách khác, dù trong `pom.xml` có dependency JPA/PostgreSQL/Redis, service này về bản chất đang chạy như một **search microservice** dùng Elasticsearch + Kafka + REST.

---

### 4.2. `com.xps.search.configuration`

#### `SecurityConfig`

Class cấu hình bảo mật.

Hiện tại cấu hình:

- Tắt CSRF.
- Dùng session stateless.
- `permitAll()` cho mọi request.
- Tắt form login.
- Bật HTTP Basic mặc định.

Ý nghĩa thực tế:

- API search đang mở công khai ở mức cấu hình hiện tại.
- Chưa có rule phân quyền nghiêm ngặt trong file này.

Nếu nhìn từ góc độ học tập:

- Đây là cấu hình tối giản để service có thể hoạt động mà không bị chặn.

---

### 4.3. `com.xps.search.controller`

#### `SearchController`

Đây là lớp nhận HTTP request từ frontend hoặc từ các service khác.

Các endpoint chính:

- `GET /search`
- `GET /search/products`
- `GET /search/shops`
- `POST /search/reindex`

##### `GET /search?keyword=...`

Tìm tổng hợp:

- Sản phẩm.
- Shop.

Đây là endpoint kiểu “search global”.

##### `GET /search/products`

Tìm riêng sản phẩm, nhận query params rất linh hoạt:

- `keyword`
- `category`
- `minPrice`
- `maxPrice`
- `rating`
- `brand`
- `location`
- `page`
- `size`
- Các attribute động như `color`, `size`, `material`, `ram`, `rom`...

Controller có hàm `toCriteria(...)` để chuyển query string thành `ProductSearchCriteria`.

Điểm quan trọng:

- `brand` và `location` có thể truyền nhiều giá trị.
- Nhiều giá trị có thể viết dạng CSV như `brand=nike,adidas`.
- Các key không nằm trong danh sách reserved sẽ được hiểu là **attribute filter động**.

Ví dụ:

```text
/search/products?keyword=giay&brand=nike,adidas&color=black&size=42&page=0&size=20
```

Trong đó:

- `brand` được tách thành list.
- `color` và `size` được đưa vào map `attributes`.

##### `GET /search/shops?keyword=...`

Tìm shop theo từ khóa.

##### `POST /search/reindex`

Xóa và tạo lại toàn bộ index search.

Trả về số lượng:

- sản phẩm đã index,
- shop đã index.

---

### 4.4. `com.xps.search.service`

Đây là package quan trọng nhất, chứa logic nghiệp vụ.

#### `SearchQueryService`

Service đọc dữ liệu từ Elasticsearch và biến nó thành response cho API.

Nó có 3 nhiệm vụ:

1. Tìm tổng hợp sản phẩm + shop theo keyword.
2. Tìm product theo criteria.
3. Tìm shop theo keyword.

##### `search(String keyword)`

Gọi `searchProducts(...)` với keyword và sau đó gọi `searchShops(keyword)`.

Ý nghĩa:

- Một keyword search có thể trả về cả product lẫn shop.

##### `searchProducts(ProductSearchCriteria criteria)`

Đây là luồng search sản phẩm chính.

Nó làm các việc sau:

- Tính `facetFields` tự động bằng `ProductFacetResolver`.
- Chuẩn hóa criteria.
- Gọi `ProductDocumentRepository.searchByCriteria(...)`.
- Map `ProductDocument` thành `ProductSearchResponse`.
- Trích filters từ aggregation.
- Trích `minPrice`, `maxPrice`, `minRating`, `maxRating`.

##### `searchShops(String keyword)`

Gọi `ShopDocumentRepository.searchByKeyword(keyword)`.

##### `extractFilters(...)`

Phần này đọc aggregation từ Elasticsearch để tạo danh sách filter.

Ví dụ:

- brand có các giá trị nào.
- location có các giá trị nào.
- attribute facet có các giá trị nào.

##### `extractPriceRange(...)` và `extractRatingRange(...)`

Đọc aggregation kiểu `stats` để lấy:

- min price
- max price
- min rating
- max rating

##### Điều đáng nhớ

`SearchQueryService` không tự truy vấn trực tiếp Elasticsearch query DSL.

Thay vào đó, nó:

- gọi repository custom,
- nhận `SearchHits`,
- xử lý kết quả trả về,
- dựng response cuối cùng.

---

#### `SearchIndexService`

Service này xử lý việc **ghi index**.

Nói đơn giản:

- `SearchQueryService` là bên đọc.
- `SearchIndexService` là bên ghi/cập nhật.

Nó nhận dữ liệu từ Kafka hoặc từ process reindex.

##### `handleProductCreated(String payload)`

Khi có event tạo sản phẩm:

- parse payload,
- lấy chi tiết sản phẩm từ product service,
- build document,
- save vào `products`,
- rebuild shop profile.

##### `handleProductUpdated(String payload)`

Tương tự create.

##### `handleProductDeleted(String payload)`

Xử lý xóa:

- parse event,
- tìm `productId`,
- xác định `shopId`,
- xóa product document,
- rebuild shop profile.

Nếu không còn sản phẩm trong shop đó:

- xóa luôn shop document.

##### `upsertProduct(ProductEvent event)`

Đây là logic chính:

- gọi `fetchProduct(...)`,
- build `ProductDocument`,
- lưu document,
- rebuild shop.

##### `buildProductDocument(ProductResponse product)`

Đây là hàm rất quan trọng.

Nó biến dữ liệu từ `product-service` thành document phục vụ search.

Các bước chính:

- Lấy danh sách variant để tính giá.
- Tìm `originalMinPrice`.
- Tìm `discountedMinPrice`.
- Xác định `promotionType`.
- Xác định `onPromotion`.
- Biến list attribute thành `Map<String, Object>`.
- Chọn ảnh đầu tiên theo `displayOrder`.
- Lấy location của shop từ `vendor-service`.
- Nếu không lấy được location thì fallback sang `originCountry`, cuối cùng là `"unknown"`.

##### Tại sao phải build document kiểu này?

Vì search engine cần dữ liệu đã chuẩn hóa:

- Một sản phẩm chỉ nên có 1 giá chính để search/filter.
- Một ảnh đại diện để hiển thị nhanh.
- Category/brand/location nên có sẵn trong document.
- Attribute nên được đóng gói thành map để filter động.

##### `rebuildShopProfile(String shopId)`

Hàm này tạo lại dữ liệu search cho shop.

Nó lấy toàn bộ product document của shop, rồi tổng hợp:

- `categories`
- `keywords`
- `topProducts`

Sau đó lưu vào index `shops`.

Nếu shop không còn sản phẩm:

- xóa shop document.

##### `buildKeywords(List<ProductDocument> products)`

Tạo danh sách keyword cho shop từ:

- product name
- category
- brand
- location
- attribute values

Nó dùng để giúp search shop tốt hơn.

##### `clearIndexes()`

Xóa toàn bộ dữ liệu trong 2 index:

- `products`
- `shops`

Hàm này được dùng trước khi reindex toàn bộ.

---

#### `SearchReindexService`

Service này dùng để build lại toàn bộ index từ đầu.

##### `reindexAll()`

Luồng:

1. Gọi `searchIndexService.clearIndexes()`.
2. Lấy danh sách sản phẩm từng trang từ `product-service`.
3. Với mỗi product:
   - lấy chi tiết đầy đủ,
   - build document,
   - lưu vào Elasticsearch.
4. Ghi nhận tất cả `shopId`.
5. Sau khi index xong product, rebuild shop profile cho từng shop.

##### Tại sao cần reindex?

Kafka event có thể bị:

- mất,
- trễ,
- lỗi consumer,
- lệch dữ liệu sau khi deploy mới.

Reindex là cách “chữa cháy” và đồng bộ lại toàn bộ search index.

---

#### `ProductFacetResolver`

Đây là một bộ suy luận facet đơn giản dựa trên keyword.

Ví dụ:

- nếu keyword có `giay`, `sneaker`, `shoe`, `dep` thì gợi ý facet:
  - `brand`
  - `size`
  - `color`
- nếu có `ao`, `shirt`, `hoodie`, `quan`, `pant` thì:
  - `brand`
  - `size`
  - `material`
- nếu có `laptop`, `notebook`, `computer`, `may tinh` thì:
  - `brand`
  - `ram`
  - `cpu`
- nếu có `phone`, `smartphone`, `dien thoai`, `mobile` thì:
  - `brand`
  - `ram`
  - `rom`
  - `color`

##### Ý nghĩa

Đây không phải AI hay machine learning.

Đây chỉ là heuristic:

- nhìn keyword,
- đoán loại sản phẩm,
- chọn ra vài facet thường dùng.

Mục tiêu là làm UI filter thông minh hơn.

---

### 4.5. `com.xps.search.repository`

Repository là lớp giao tiếp với Elasticsearch.

#### `ProductDocumentRepository`

Kế thừa:

- `ElasticsearchRepository<ProductDocument, String>`
- `ProductDocumentRepositoryCustom`

Có thêm method:

- `findByShopId(String shopId)`

Ý nghĩa:

- Dùng CRUD cơ bản của Spring Data Elasticsearch.
- Dùng thêm custom query phức tạp qua interface riêng.

#### `ProductDocumentRepositoryCustom`

Khai báo các method custom:

- `searchByKeyword(String keyword)`
- `searchByCriteria(ProductSearchCriteria criteria)`

#### `ProductDocumentRepositoryImpl`

Đây là phần xây query thật sự.

##### Search theo keyword

`searchByKeyword` chỉ là wrapper:

- tạo criteria với keyword,
- page 0,
- size mặc định,
- gọi `searchByCriteria`.

##### Search theo criteria

Đây là nơi xây `NativeQuery` với Elasticsearch query DSL.

Các thành phần chính:

- `bool`
- `must`
- `filter`
- `multiMatch`
- `term`
- `terms`
- `range`
- `aggregations`

##### `must`

Nếu có keyword:

- dùng `multiMatch` trên các field:
  - `name^4`
  - `description^2`
  - `category^2`
  - `brand^2`
  - `location`

`^4`, `^2` là **boost**.

Ý nghĩa:

- field có boost cao sẽ được ưu tiên xếp hạng hơn.
- tên sản phẩm quan trọng nhất nên có boost cao nhất.

Nếu không có keyword:

- dùng `matchAll`.

##### `filter`

Filter dùng cho các điều kiện:

- `category`
- `brand`
- `location`
- `priceFrom` >= minPrice
- `priceFrom` <= maxPrice
- `ratingAverage` >= rating
- `attributes.<key>.keyword`

Filter trong Elasticsearch khác `must` ở chỗ:

- không ảnh hưởng đến score,
- tối ưu cho lọc chính xác.

##### `attributes.<key>.keyword`

Đây là cách search thuộc tính động.

Ví dụ document có:

```json
"attributes": {
  "color": "black",
  "size": "42"
}
```

Thì query có thể lọc:

- `attributes.color.keyword = black`
- `attributes.size.keyword = 42`

##### Aggregation

Repository thêm aggregation để frontend lấy filter options:

- terms aggregation cho `brand`
- terms aggregation cho `location`
- stats aggregation cho `priceFrom`
- stats aggregation cho `ratingAverage`
- terms aggregation cho các facet field động trong `attributes`

##### Vì sao dùng repository custom?

Vì search này không đơn giản là “find all”.

Nó cần:

- query full-text,
- filter nhiều field,
- aggregate,
- phân trang,
- hỗ trợ thuộc tính động.

Spring Data repository mặc định không đủ linh hoạt, nên dùng custom implementation.

#### `ShopDocumentRepository`

Repository cho shop document.

#### `ShopDocumentRepositoryCustom`

Khai báo search custom cho shop.

#### `ShopDocumentRepositoryImpl`

Search shop theo keyword bằng `multiMatch` trên:

- `shopName^3`
- `categories`
- `keywords`
- `topProducts`

Nếu keyword rỗng:

- trả về list rỗng.

---

### 4.6. `com.xps.search.kafka.consumer`

#### `ProductEventConsumer`

Đây là Kafka consumer nhận event từ các topic:

- `product-created-topic`
- `product-updated-topic`
- `product-deleted-topic`

Nó chạy trong consumer group:

- `search-service-group`

Vai trò:

- nghe event,
- chuyển payload sang `SearchIndexService`.

Đây là phần làm cho search index luôn gần realtime với product data.

---

### 4.7. `com.xps.search.client`

Package này chứa các client gọi sang service khác qua REST.

#### `ProductClient`

Gọi sang `product-service`.

Các hàm:

- `getProducts(page, size)`
- `getProductById(productId)`

#### `VendorClient`

Gọi sang `vendor-service`.

Các hàm:

- `getShopById(shopId)`

##### Tại sao search-service cần gọi service khác?

Vì Elasticsearch chỉ giữ bản copy search-oriented.

Khi cần dữ liệu đầy đủ hoặc dữ liệu chuẩn hóa, search-service phải gọi:

- product-service để lấy chi tiết sản phẩm,
- vendor-service để lấy tên shop, location, v.v.

##### Lưu ý thiết kế

Ở project này, client được viết bằng `RestTemplate`, không phải `@FeignClient`, dù có dependency OpenFeign.

---

### 4.8. `com.xps.search.dto`

Đây là package chứa tất cả DTO.

#### `dto.ApiResponse`

Wrapper response chung của API search-service.

Các field:

- `code`
- `message`
- `result`

Mặc định `code = 1000`.

`@JsonInclude(JsonInclude.Include.NON_NULL)` giúp không trả field null ra JSON.

#### `dto.document`

Chứa document Elasticsearch.

##### `ProductDocument`

Đại diện cho dữ liệu sản phẩm trong index `products`.

Các field quan trọng:

- `productId`
- `shopId`
- `name`
- `description`
- `category`
- `brand`
- `location`
- `imageUrl`
- `priceFrom`
- `originalPriceFrom`
- `onPromotion`
- `promotionType`
- `ratingCount`
- `ratingAverage`
- `attributes`
- `updatedAt`

##### `ShopDocument`

Đại diện cho dữ liệu shop trong index `shops`.

Các field:

- `shopId`
- `shopName`
- `categories`
- `keywords`
- `topProducts`
- `updatedAt`

#### `dto.event`

Chứa model của event nhận từ Kafka.

##### `ProductEvent`

Record rất nhỏ, chỉ giữ những field cốt lõi:

- `productId`
- `shopId`
- `name`
- `description`
- `category`

Payload Kafka thực tế có thể khác nhau, nên `SearchIndexService.parseEvent(...)` được viết khá linh hoạt để đọc nhiều kiểu field name khác nhau.

#### `dto.productapi`

Chứa DTO dùng để parse response từ `product-service`.

Những class này là contract trung gian giữa search-service và product-service.

Các class chính:

- `ApiResponse<T>`
- `PageResponse<T>`
- `ProductResponse`
- `ProductDisplayResponse`
- `ProductVariantResponse`
- `ProductImageResponse`
- `ProductAttributeResponse`
- `BrandResponse`
- `CategoryResponse`

##### Ý nghĩa từng class

- `ProductResponse`: chi tiết sản phẩm đầy đủ.
- `ProductDisplayResponse`: dữ liệu rút gọn để list sản phẩm theo trang.
- `PageResponse<T>`: wrapper phân trang.
- `ProductVariantResponse`: thông tin variant và giá.
- `ProductImageResponse`: ảnh sản phẩm.
- `ProductAttributeResponse`: thuộc tính động.
- `BrandResponse` / `CategoryResponse`: brand/category lồng trong response.

#### `dto.response`

Chứa response trả về cho API của search-service.

##### `SearchResponse`

Kết quả search tổng hợp:

- `products`
- `shops`

##### `ProductSearchResponse`

Kết quả 1 sản phẩm trong màn hình search.

##### `ProductSearchResult`

Kết quả search sản phẩm chi tiết hơn, gồm:

- `products`
- `filters`
- `minPrice`
- `maxPrice`
- `minRating`
- `maxRating`

##### `ShopSearchResponse`

Kết quả search shop.

##### `ReindexResponse`

Số lượng dữ liệu đã index lại.

#### `dto.vendor`

Chứa DTO đọc response từ `vendor-service`.

##### `ShopResponse`

Đại diện cho shop đầy đủ từ vendor-service.

---

## 5. Elasticsearch mapping trong project này

Phần này rất quan trọng để hiểu vì sao một số field được khai báo là `Text`, một số là `Keyword`.

### 5.1. `ProductDocument`

#### `Text`

Field kiểu `Text` dùng cho full-text search.

Trong project:

- `name`
- `description`
- `category`

được khai báo `Text`.

Lý do:

- Elasticsearch có thể phân tích văn bản thành token.
- Tìm kiếm gần đúng và match nhiều từ tốt hơn.

#### `Keyword`

Field kiểu `Keyword` dùng cho:

- filter chính xác,
- aggregation,
- sort chính xác.

Trong project:

- `shopId`
- `brand`
- `location`
- `imageUrl`
- `promotionType`

được khai báo `Keyword`.

#### `Double`, `Integer`, `Boolean`, `Date`

Các field số và ngày:

- `priceFrom`
- `originalPriceFrom`
- `ratingCount`
- `ratingAverage`
- `onPromotion`
- `updatedAt`

được map đúng kiểu để:

- filter range,
- thống kê stats,
- sort,
- so sánh số học.

#### `Object`

`attributes` là map động.

Điều này cho phép lưu dữ liệu kiểu:

```json
"attributes": {
  "color": "black",
  "size": "42"
}
```

và query theo key động.

### 5.2. `ShopDocument`

`shopName`, `categories`, `keywords`, `topProducts` đều dùng `Text` vì mục tiêu chính là tìm kiếm theo nội dung.

---

## 6. Cách query sản phẩm hoạt động

### 6.1. Full-text search

Khi có keyword, query dùng `multiMatch`.

Ví dụ user nhập:

```text
giay the thao nike
```

Elasticsearch sẽ tìm trên nhiều field:

- tên sản phẩm,
- mô tả,
- category,
- brand,
- location.

Field nào khớp nhiều hơn và có boost cao hơn sẽ có score cao hơn.

### 6.2. Filter chính xác

Khi user lọc:

- brand
- location
- price
- rating
- attribute

thì search-service thêm các `filter` vào bool query.

Điều này giúp:

- chỉ lấy document đúng điều kiện,
- không làm rối score search.

### 6.3. Aggregation

Sau khi lọc, Elasticsearch vẫn trả thêm aggregation để biết:

- có những brand nào còn trong tập kết quả,
- location nào còn,
- giá thấp nhất/cao nhất là bao nhiêu,
- rating thấp nhất/cao nhất là bao nhiêu,
- các value attribute nào có thể dùng làm filter.

Đây là nền tảng của giao diện lọc bên trái hoặc filter bar.

---

## 7. Cách query shop hoạt động

Search shop đơn giản hơn product.

Nó dùng `multiMatch` trên:

- tên shop,
- category,
- keyword,
- top products.

Mục tiêu là:

- user gõ tên shop,
- hoặc gõ một loại sản phẩm,
- hoặc gõ keyword liên quan,
- thì shop vẫn có cơ hội xuất hiện.

---

## 8. Reindex là gì và vì sao cần?

Reindex là quá trình dựng lại toàn bộ dữ liệu search từ dữ liệu nguồn.

### Lý do cần reindex

Ví dụ:

- hệ thống vừa deploy thay đổi mapping,
- data trong Elasticsearch bị lệch,
- Kafka consumer bị lỗi một thời gian,
- cần đồng bộ lại toàn bộ.

### Quy trình reindex của project này

1. Xóa sạch `products` và `shops`.
2. Lấy sản phẩm từ product-service theo trang.
3. Mỗi sản phẩm:
   - lấy chi tiết,
   - build document,
   - lưu lại.
4. Sau khi xong sản phẩm:
   - rebuild shop profile.

### Ưu điểm

- Dễ khôi phục dữ liệu search.
- Không phụ thuộc hoàn toàn vào event realtime.

---

## 9. Những điểm thiết kế đáng chú ý

### 9.1. Denormalization

Search index không lưu dữ liệu theo kiểu normalized như database.

Ví dụ:

- `ProductDocument` đã chứa category, brand, location, ảnh, giá.
- `ShopDocument` đã chứa list category, keywords, top products.

Điều này giúp search nhanh hơn.

### 9.2. Dữ liệu search là dữ liệu “phục vụ hiển thị”

Không phải mọi field từ product-service đều được đưa vào Elasticsearch.

Chỉ giữ những field cần cho:

- search,
- filter,
- hiển thị card sản phẩm,
- hiển thị card shop.

### 9.3. Lấy giá từ variants

`SearchIndexService.buildProductDocument(...)` không lấy trực tiếp một giá duy nhất từ product.

Nó duyệt toàn bộ variant để tìm:

- giá thấp nhất,
- giá gốc thấp nhất,
- trạng thái khuyến mãi.

Vì vậy search card sản phẩm phản ánh dữ liệu bán hàng thực tế hơn.

### 9.4. Fallback an toàn

Nhiều nơi trong code có fallback:

- payload Kafka không parse được thì bỏ qua.
- product không fetch được thì log warning.
- shop location không lấy được thì dùng originCountry hoặc `"unknown"`.
- shop name không lấy được thì dùng shopId.

Mục tiêu là:

- service không chết chỉ vì một record lỗi.

### 9.5. Tách read và write

Code tách rõ:

- `SearchQueryService` cho đọc.
- `SearchIndexService` cho ghi.
- `SearchReindexService` cho rebuild toàn bộ.

Đây là thiết kế khá sạch cho search microservice.

---

## 10. Luồng ví dụ thực tế

### Ví dụ 1: User tìm `giay nike`

1. Frontend gọi `GET /search/products?keyword=giay nike`.
2. Controller tạo `ProductSearchCriteria`.
3. `ProductFacetResolver` đoán có thể là nhóm giày.
4. Repository build query:
   - `multiMatch`
   - filter nếu có
   - aggregation brand/location/price/rating
5. Elasticsearch trả kết quả.
6. Service map thành `ProductSearchResult`.

### Ví dụ 2: Có sản phẩm mới được tạo

1. `product-service` phát event lên Kafka.
2. `ProductEventConsumer` nhận event.
3. `SearchIndexService` gọi `ProductClient.getProductById(...)`.
4. Build `ProductDocument`.
5. Save vào `products`.
6. Rebuild `ShopDocument`.

### Ví dụ 3: Reindex toàn bộ

1. Gọi `POST /search/reindex`.
2. `clearIndexes()`.
3. Duyệt toàn bộ sản phẩm theo trang.
4. Index lại từng sản phẩm.
5. Rebuild shop profiles.

---

## 11. Các dependency trong `pom.xml` nên hiểu thế nào?

### 11.1. Thư viện đang dùng thật sự

- `spring-boot-starter-web`: xây REST API.
- `spring-kafka`: consumer Kafka.
- `spring-boot-starter-data-elasticsearch`: làm việc với Elasticsearch.
- `spring-cloud-starter-openfeign`: có trong dependency, nhưng code hiện tại đang dùng `RestTemplate`.
- `spring-boot-starter-validation`: validate request nếu cần.
- `lombok`: giảm boilerplate.
- `mapstruct`: cấu hình sẵn, nhưng trong code search-service hiện chưa thấy mapper rõ ràng.

### 11.2. Thư viện có trong pom nhưng runtime không dùng theo config hiện tại

- `spring-boot-starter-data-jpa`
- `postgresql`
- `spring-boot-starter-data-redis`

Lý do:

- Application đã exclude auto-config datasource/JPA.

Nên nếu chỉ nhìn vào `search-service`, đây không phải service database-centric.

---

## 12. Tóm tắt ngắn gọn cho người mới

Nếu phải nhớ 5 ý:

1. `search-service` là service chuyên tìm kiếm, không giữ dữ liệu gốc.
2. Elasticsearch dùng để lưu `ProductDocument` và `ShopDocument`.
3. Kafka event giúp search index cập nhật gần realtime.
4. API search hỗ trợ keyword, filter, facet, min/max price, rating.
5. Reindex là cơ chế dựng lại toàn bộ index khi cần đồng bộ lại dữ liệu.

---

## 13. Gợi ý đọc code theo thứ tự

Nếu bạn muốn tự học code này, nên đọc theo thứ tự:

1. `SearchServiceApplication`
2. `SearchController`
3. `SearchQueryService`
4. `SearchIndexService`
5. `SearchReindexService`
6. `ProductDocumentRepositoryImpl`
7. `ShopDocumentRepositoryImpl`
8. `ProductDocument` và `ShopDocument`
9. Các DTO trong `dto/productapi` và `dto/response`
10. `ProductEventConsumer`

---

## 14. Kết luận

`search-service` là một microservice được thiết kế để biến dữ liệu từ product/vendor service thành một hệ search tối ưu cho Elasticsearch.

Nó làm ba việc chính:

- Đồng bộ dữ liệu vào index.
- Tìm kiếm nhanh theo từ khóa và bộ lọc.
- Trả về dữ liệu đã được tổng hợp sẵn cho frontend.

Nếu bạn hiểu được ba lớp:

- `SearchIndexService` = ghi index,
- `SearchQueryService` = đọc index,
- `ProductDocumentRepositoryImpl` = cách Elasticsearch query thật sự được dựng,

thì bạn đã nắm phần cốt lõi của service này.
