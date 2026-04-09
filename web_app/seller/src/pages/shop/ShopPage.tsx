import { useSellerPortal } from "../../context/SellerPortalContext";
import "./ShopPage.css";

export const ShopPage = () => {
  const { shop } = useSellerPortal();
  const createdAt = shop?.createdAt ? new Date(shop.createdAt).toLocaleString("vi-VN") : "--";
  const updatedAt = shop?.updatedAt ? new Date(shop.updatedAt).toLocaleString("vi-VN") : "--";
  const shopInitial = shop?.name?.charAt(0).toUpperCase() || "S";

  return (
    <div className="shop-page">
      <div className="page-header">
        <h1>Quan ly shop</h1>
      </div>

      <div className="info-section">
        <div className="shop-header-card">
          <div className="shop-avatar-large">{shopInitial}</div>
          <div className="shop-header-info">
            <div className="shop-title">
              <h2>{shop?.name}</h2>
              <span className="verified-badge">{shop?.status}</span>
            </div>
            <div className="shop-stats-row">
              <div className="stat-item">
                <span className="stat-icon">ID</span>
                <span className="stat-text">{shop?.shopId}</span>
              </div>
              <div className="stat-item">
                <span className="stat-icon">Owner</span>
                <span className="stat-text">{shop?.ownerId}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="metrics-grid">
          <div className="metric-card">
            <p className="metric-label">Ngay Tao</p>
            <p className="metric-value small">{createdAt}</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Cap Nhat Cuoi</p>
            <p className="metric-value small">{updatedAt}</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Trang Thai</p>
            <p className="metric-value">{shop?.status}</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">Seller Flow</p>
            <p className="metric-value">Ready</p>
          </div>
        </div>
      </div>

      <div className="performance-section">
        <h3>Mo ta shop</h3>
        <div className="performance-grid">
          <div className="perf-card">
            <p className="perf-label">Thong Tin Hien Co</p>
            <p className="perf-value long">{shop?.description || "Shop chua co mo ta."}</p>
            <p className="perf-trend success">Du lieu hien tai dang lay truc tiep tu vendor-service.</p>
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h3>Buoc tiep theo</h3>
        <div className="settings-list">
          <div className="setting-item">
            <div className="setting-info">
              <h4>Bo sung cap nhat shop</h4>
              <p>Them API update shop khi ban muon mo rong seller portal.</p>
            </div>
            <button className="setting-arrow">01</button>
          </div>
          <div className="setting-item">
            <div className="setting-info">
              <h4>Noi them dashboard metrics</h4>
              <p>Ket noi order, review, doanh thu khi cac service san sang.</p>
            </div>
            <button className="setting-arrow">02</button>
          </div>
          <div className="setting-item">
            <div className="setting-info">
              <h4>Duy tri login logic hien tai</h4>
              <p>Phan seller dang dung login cu va chi tach phan check shop sang frontend.</p>
            </div>
            <button className="setting-arrow">03</button>
          </div>
        </div>
      </div>
    </div>
  );
};
