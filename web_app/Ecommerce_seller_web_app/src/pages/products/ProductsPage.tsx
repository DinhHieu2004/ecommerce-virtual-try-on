import { useState } from "react";
import "./ProductsPage.css";

export const ProductsPage = () => {
  const [activeTab, setActiveTab] = useState("all");

  const products = [
    {
      id: 1,
      name: "Áo thun nam cotton",
      sku: "TS001",
      price: "₫150.000",
      stock: 45,
      rating: 4.8,
      sold: 234,
      status: "active",
    },
    {
      id: 2,
      name: "Quần jean nữ ống rộng",
      sku: "TS002",
      price: "₫250.000",
      stock: 23,
      rating: 4.5,
      sold: 156,
      status: "active",
    },
    {
      id: 3,
      name: "Váy midi hoa",
      sku: "TS003",
      price: "₫320.000",
      stock: 12,
      rating: 4.9,
      sold: 89,
      status: "active",
    },
    {
      id: 4,
      name: "Áo khoác denim",
      sku: "TS004",
      price: "₫380.000",
      stock: 5,
      rating: 0,
      sold: 0,
      status: "pending",
    },
  ];

  const tabs = [
    { id: "all", label: "Tất cả", count: 4 },
    { id: "active", label: "Đang hoạt động", count: 3 },
    { id: "violation", label: "Vi phạm", count: 0 },
    { id: "pending", label: "Chờ duyệt", count: 1 },
    { id: "awaiting", label: "Chưa được đăng", count: 0 },
  ];

  const filteredProducts = activeTab === "all" 
    ? products 
    : products.filter(p => p.status === activeTab);

  return (
    <div className="products-page">
      <div className="page-header">
        <h1>Sản Phẩm</h1>
        <button className="btn-primary">+ Thêm 1 sản phẩm mới</button>
      </div>

      {/* Tabs */}
      <div className="tabs-section">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`tab ${activeTab === tab.id ? "active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
            <span className="tab-count">{tab.count > 0 ? tab.count : ""}</span>
          </button>
        ))}
      </div>

      {/* Filter Section */}
      <div className="filter-section">
        <div className="filter-left">
          <input
            type="text"
            placeholder="Tìm Tên sản phẩm, SKU sản phẩm, SKU phân loại"
            className="search-input"
          />
        </div>
        <div className="filter-right">
          <select className="filter-select">
            <option>Áp dụng</option>
            <option>Bộ lọc 1</option>
            <option>Bộ lọc 2</option>
          </select>
          <select className="filter-select">
            <option>Đặt lại</option>
          </select>
        </div>
      </div>

      {/* Products Table */}
      <div className="table-container">
        <table className="products-table">
          <thead>
            <tr>
              <th style={{ width: "35%" }}>Tên Sản Phẩm</th>
              <th style={{ width: "12%" }}>Giá</th>
              <th style={{ width: "12%" }}>Kho Hàng</th>
              <th style={{ width: "12%" }}>Hiệu Suất</th>
              <th style={{ width: "12%" }}>Đánh Giá</th>
              <th style={{ width: "15%" }}>Thao Tác</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.length > 0 ? (
              filteredProducts.map((product) => (
                <tr key={product.id}>
                  <td className="product-cell">
                    <div className="product-info">
                      <div className="product-image">📷</div>
                      <div>
                        <p className="product-name">{product.name}</p>
                        <p className="product-sku">SKU hàng loạt: {product.sku}</p>
                      </div>
                    </div>
                  </td>
                  <td className="price">{product.price}</td>
                  <td>
                    <span className={`stock ${product.stock < 20 ? "low" : "normal"}`}>
                      {product.stock}
                    </span>
                  </td>
                  <td className="performance">
                    <div className="performance-info">
                      <span className="sold">{product.sold}</span>
                      <span className="sold-unit">Đã bán</span>
                    </div>
                  </td>
                  <td>
                    {product.rating > 0 ? (
                      <span className="rating">⭐ {product.rating}</span>
                    ) : (
                      <span className="rating-empty">Chưa có đánh giá</span>
                    )}
                  </td>
                  <td>
                    <div className="actions">
                      <button className="action-btn" title="Chỉnh sửa">
                        ✏️
                      </button>
                      <button className="action-btn" title="Xóa">
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="empty-state">
                  Không có sản phẩm nào
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
