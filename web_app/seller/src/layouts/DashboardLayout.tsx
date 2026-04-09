import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useSellerPortal } from "../context/SellerPortalContext";
import "./DashboardLayout.css";

export const DashboardLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { shop, logout } = useSellerPortal();

  const menuItems = [
    { label: "Tong quan", path: "/dashboard" },
    { label: "Quan ly don hang", path: "/orders" },
    { label: "Quan ly san pham", path: "/products" },
    {
      label: "Kenh marketing",
      path: "/marketing",
      children: [
        { label: "Khuyến mãi", path: "/marketing/promotions" },
        { label: "Flash Sale", path: "/marketing/flash-sales" },
      ],
    },
    { label: "Quan ly shop", path: "/shop" },
  ];

  const shopInitial = shop?.name?.charAt(0).toUpperCase() || "S";

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="logo-section">
            <h1 className="logo" onClick={() => navigate("/dashboard")}>
              ShopX
            </h1>
            <span className="logo-subtitle">Seller Center</span>
          </div>

          <div className="header-right">
            <div className="header-shop-chip">
              <span className="chip-label">Shop hien tai</span>
              <strong>{shop?.name || "Seller"}</strong>
            </div>

            <button className="profile-btn" onClick={logout}>
              <span className="profile-avatar">{shopInitial}</span>
              <span className="logout-label">Dang xuat</span>
            </button>
          </div>
        </div>
      </header>

      <div className="dashboard-main">
        <aside className="sidebar">
          <nav className="menu">
            {menuItems.map((item) => (
              <div key={item.path}>
                <button
                  className={`menu-item ${location.pathname === item.path ? "active" : ""}`}
                  onClick={() => navigate(item.path)}
                >
                  <span className="menu-label">{item.label}</span>
                </button>

                {item.children && (
                  <div className="submenu">
                    {item.children.map((c) => (
                      <button
                        key={c.path}
                        className={`menu-item submenu-item ${location.pathname === c.path ? "active" : ""}`}
                        onClick={() => navigate(c.path)}
                      >
                        <span className="menu-label">{c.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>

          <div className="sidebar-footer">
            <div className="shop-card">
              <div className="shop-avatar-large">{shopInitial}</div>
              <div className="shop-info">
                <p className="shop-name">{shop?.name}</p>
                <p className="shop-status">{shop?.status}</p>
              </div>
            </div>
          </div>
        </aside>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
