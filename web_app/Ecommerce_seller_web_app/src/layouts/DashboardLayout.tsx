import { Outlet, useNavigate, useLocation } from "react-router-dom";
import "./DashboardLayout.css";

export const DashboardLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    { label: "Quản Lý Đơn Hàng", path: "/orders" },
    { label: "Quản Lý Sản Phẩm", path: "/products" },
    { label: "Kênh Marketing", path: "/marketing" },
    { label: "Chăm Sóc Khách Hàng", path: "/support" },
    { label: "Tài Chính", path: "/finance" },
    { label: "Quản Lý Shop", path: "/shop" },
    { label: "Dự Liệu", path: "/analytics" },
  ];

  return (
    <div className="dashboard-container">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-content">
          <div className="logo-section">
            <h1 className="logo">ShopX</h1>
            <span className="logo-subtitle">Seller Center</span>
          </div>
          <div className="header-right">
            <div className="notification-badge">
              <span className="notification-icon">🔔</span>
              <span className="badge">3</span>
            </div>
            <button className="profile-btn">
              <span className="profile-avatar">H</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="dashboard-main">
        {/* Sidebar */}
        <aside className="sidebar">
          <nav className="menu">
            {menuItems.map((item) => (
              <button
                key={item.path}
                className={`menu-item ${location.pathname === item.path ? "active" : ""}`}
                onClick={() => navigate(item.path)}
              >
                <span className="menu-label">{item.label}</span>
              </button>
            ))}
          </nav>

          {/* Sidebar Footer */}
          <div className="sidebar-footer">
            <div className="shop-card">
              <div className="shop-avatar-large">H</div>
              <div className="shop-info">
                <p className="shop-name">HOOD Shop 01</p>
                <p className="shop-status">Hoạt động</p>
              </div>
            </div>
          </div>
        </aside>

        {/* Content Area */}
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
