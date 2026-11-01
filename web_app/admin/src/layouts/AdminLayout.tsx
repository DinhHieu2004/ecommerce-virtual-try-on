import { NavLink, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAdminAuth } from "../context/AdminAuthContext";
import { PERMISSIONS, hasAnyPermission } from "../features/auth/permissions";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { AdminAiChatDock } from "../features/ai-chat/AdminAiChatDock";
import "./AdminLayout.css";

const navItems = [
  { to: "/dashboard", key: "dashboard", end: true, permissions: [PERMISSIONS.DASHBOARD_VIEW] },
  { to: "/users", key: "users", permissions: [PERMISSIONS.USER_VIEW] },
  { to: "/orders", key: "orders", permissions: [PERMISSIONS.ORDER_VIEW] },
  { to: "/shops", key: "shops", permissions: [PERMISSIONS.SHOP_VIEW] },
  { to: "/reviews", key: "reviews", permissions: [PERMISSIONS.REVIEW_VIEW] },
  { to: "/categories", key: "categories", permissions: [PERMISSIONS.PRODUCT_VIEW] },
  { to: "/shop-promotions", key: "promotions", permissions: [PERMISSIONS.PROMOTION_VIEW] },
  { to: "/sitewide-discounts", key: "discounts", permissions: [PERMISSIONS.PROMOTION_VIEW] },
  { to: "/collections", key: "collections", permissions: [PERMISSIONS.PROMOTION_VIEW] },
  { to: "/vouchers", key: "vouchers", permissions: [PERMISSIONS.PROMOTION_VIEW] },
  { to: "/notifications", key: "notifications", permissions: [PERMISSIONS.NOTIFICATION_VIEW] },
  { to: "/banners", key: "banners", permissions: [PERMISSIONS.NOTIFICATION_VIEW] },
  { to: "/home-content", key: "homeContent", permissions: [PERMISSIONS.NOTIFICATION_VIEW] },
  { to: "/complaints", key: "complaints", permissions: [PERMISSIONS.COMPLAINT_VIEW] },
  { to: "/roles", key: "roles", permissions: [PERMISSIONS.ROLE_VIEW] },
];

export function AdminLayout() {
  const { t } = useTranslation();
  const { user, logout } = useAdminAuth();

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-logo">A</div>
          <div>
            <strong>ATELIER Admin</strong>
            <span>{t("layout.brandSubtitle")}</span>
          </div>
        </div>

        <LanguageSwitcher />

        <nav className="admin-nav">
          {navItems.filter((item) => hasAnyPermission(user, item.permissions)).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}
            >
              {t(`layout.${item.key}`)}
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <div>
            <p>{t("layout.signedInAs")}</p>
            <strong>{user?.username || "admin"}</strong>
          </div>
          <button className="admin-logout-btn" onClick={logout}>
            {t("common.logout")}
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>

      <AdminAiChatDock />
    </div>
  );
}
