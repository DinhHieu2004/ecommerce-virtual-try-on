import { useTranslation } from "react-i18next";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { ChatDock } from "../features/chat";
import { useSellerPortal } from "../context/SellerPortalContext";
import "./DashboardLayout.css";

export const DashboardLayout = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { shop, logout } = useSellerPortal();

  const handleLanguageChange = (lang: string) => {
    void i18n.changeLanguage(lang);
  };

  const menuItems = [
    { label: t("layout.menu.overview"), path: "/dashboard" },
    { label: t("layout.menu.orders"), path: "/orders" },
    { label: t("layout.menu.returns"), path: "/returns" },
    { label: t("layout.menu.products"), path: "/products" },
    {
      label: t("layout.menu.marketing"),
      path: "/marketing",
      children: [
        { label: t("layout.menu.promotions"), path: "/marketing/promotions" },
        { label: t("layout.menu.flashSales"), path: "/marketing/flash-sales" },
        { label: t("layout.menu.collections", { defaultValue: "Bo suu tap" }), path: "/marketing/collections" },
      ],
    },
    { label: t("layout.menu.shop"), path: "/shop" },
  ];

  const shopInitial = shop?.name?.charAt(0).toUpperCase() || "S";
  const shopAvatar = shop?.avatar;
  const fallbackName = shop?.name || t("layout.defaultSeller");

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="logo-section">
            <h1 className="logo" onClick={() => navigate("/dashboard")}>
              ATELIER
            </h1>
            <span className="logo-subtitle">{t("layout.logoSubtitle")}</span>
          </div>

          <div className="header-right">
            <div className="header-shop-chip">
              <span className="chip-label">{t("layout.currentShop")}</span>
              <strong>{fallbackName}</strong>
            </div>

            <div className="language-switcher">
              <button
                className={`lang-btn ${i18n.language === "en" ? "active" : ""}`}
                onClick={() => handleLanguageChange("en")}
                title={t("switchLanguage")}
              >
                EN
              </button>
              <button
                className={`lang-btn ${i18n.language === "vi" ? "active" : ""}`}
                onClick={() => handleLanguageChange("vi")}
                title={t("switchLanguage")}
              >
                VI
              </button>
            </div>

            <button className="profile-btn" onClick={logout}>
              <span className="profile-avatar">
                {shopAvatar ? <img src={shopAvatar} alt={fallbackName} /> : shopInitial}
              </span>
              <span className="logout-label">{t("logout")}</span>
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
                    {item.children.map((child) => (
                      <button
                        key={child.path}
                        className={`menu-item submenu-item ${location.pathname === child.path ? "active" : ""}`}
                        onClick={() => navigate(child.path)}
                      >
                        <span className="menu-label">{child.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>

          <div className="sidebar-footer">
            <div className="shop-card">
              <div className="shop-avatar-large">
                {shopAvatar ? <img src={shopAvatar} alt={fallbackName} /> : shopInitial}
              </div>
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

      <ChatDock />
    </div>
  );
};
