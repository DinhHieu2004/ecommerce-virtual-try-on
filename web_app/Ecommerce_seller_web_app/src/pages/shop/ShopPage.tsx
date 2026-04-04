import "./ShopPage.css";

export const ShopPage = () => {
  const shopInfo = {
    name: "HOOD Shop 01",
    rating: 4.8,
    followers: 12500,
    products: 156,
    response_rate: 98,
    response_time: "1 giờ",
    verified: true,
    totalRevenue: "₫125.500.000",
    totalOrders: 234,
    newCustomers: 45,
    completionRate: 98.3,
  };

  return (
    <div className="shop-page">
      <div className="page-header">
        <h1>Quản Lý Shop</h1>
      </div>

      {/* Shop Info Card */}
      <div className="info-section">
        <div className="shop-header-card">
          <div className="shop-avatar-large">H</div>
          <div className="shop-header-info">
            <div className="shop-title">
              <h2>{shopInfo.name}</h2>
              {shopInfo.verified && <span className="verified-badge">✓ Xác minh</span>}
            </div>
            <div className="shop-stats-row">
              <div className="stat-item">
                <span className="stat-icon">⭐</span>
                <span className="stat-text">{shopInfo.rating} ({shopInfo.followers} người theo dõi)</span>
              </div>
              <div className="stat-item">
                <span className="stat-icon">📦</span>
                <span className="stat-text">{shopInfo.products} sản phẩm</span>
              </div>
            </div>
          </div>
        </div>

        {/* Shop Metrics */}
        <div className="metrics-grid">
          <div className="metric-card">
            <p className="metric-label">Tỷ Lệ Phản Hồi</p>
            <p className="metric-value">{shopInfo.response_rate}%</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Thời Gian Phản Hồi</p>
            <p className="metric-value">{shopInfo.response_time}</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Tuổi Shop</p>
            <p className="metric-value">8 tháng</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Đơn Hoàn Thành</p>
            <p className="metric-value">{shopInfo.completionRate}%</p>
          </div>
        </div>
      </div>

      {/* Performance Section */}
      <div className="performance-section">
        <h3>Hiệu Suất Shop</h3>
        <div className="performance-grid">
          <div className="perf-card">
            <p className="perf-label">Doanh Thu Tháng Này</p>
            <p className="perf-value">{shopInfo.totalRevenue}</p>
            <p className="perf-trend success">↑ 28% so với tháng trước</p>
          </div>
          <div className="perf-card">
            <p className="perf-label">Đơn Hàng Tháng Này</p>
            <p className="perf-value">{shopInfo.totalOrders}</p>
            <p className="perf-trend success">↑ 15% so với tháng trước</p>
          </div>
          <div className="perf-card">
            <p className="perf-label">Khách Hàng Mới</p>
            <p className="perf-value">{shopInfo.newCustomers}</p>
            <p className="perf-trend success">↑ 12% so với tháng trước</p>
          </div>
        </div>
      </div>

      {/* Settings Sections */}
      <div className="settings-section">
        <h3>Cài Đặt Shop</h3>
        <div className="settings-list">
          <div className="setting-item">
            <div className="setting-info">
              <h4>Thông Tin Cơ Bản</h4>
              <p>Cập nhật tên shop, logo, banner</p>
            </div>
            <button className="setting-arrow">→</button>
          </div>
          <div className="setting-item">
            <div className="setting-info">
              <h4>Địa Chỉ & Giao Hàng</h4>
              <p>Quản lý địa chỉ gửi hàng, phương thức vận chuyển</p>
            </div>
            <button className="setting-arrow">→</button>
          </div>
          <div className="setting-item">
            <div className="setting-info">
              <h4>Chính Sách & Quy Tắc</h4>
              <p>Đặt chính sách hoàn trả, bảo hành</p>
            </div>
            <button className="setting-arrow">→</button>
          </div>
          <div className="setting-item">
            <div className="setting-info">
              <h4>Tài Khoản Ngân Hàng</h4>
              <p>Liên kết tài khoản thanh toán</p>
            </div>
            <button className="setting-arrow">→</button>
          </div>
        </div>
      </div>
    </div>
  );
};
