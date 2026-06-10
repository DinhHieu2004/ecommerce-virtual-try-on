import { NavLink, Outlet } from "react-router-dom";
import { useAdminAuth } from "../context/AdminAuthContext";
import "./AdminLayout.css";

export function AdminLayout() {
  const { user, logout } = useAdminAuth();

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-logo">S</div>
          <div>
            <strong>ShopX Admin</strong>
            <span>Admin operations</span>
          </div>
        </div>

        <nav className="admin-nav">
          <NavLink to="/dashboard" end className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}>
            Dashboard
          </NavLink>
          <NavLink to="/users" className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}>
            Users
          </NavLink>
          <NavLink to="/orders" className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}>
            Orders
          </NavLink>
          <NavLink to="/reviews" className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}>
            Reviews
          </NavLink>
          <NavLink to="/categories" className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}>
            Categories
          </NavLink>
          <NavLink to="/discounts" className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}>
            Discounts
          </NavLink>
          <NavLink to="/vouchers" className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}>
            Vouchers
          </NavLink>
          <NavLink to="/notifications" className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}>
            Notifications
          </NavLink>
          <NavLink to="/banners" className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}>
            Banners
          </NavLink>
          <NavLink to="/complaints" className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}>
            Complaints
          </NavLink>
        </nav>

        <div className="admin-sidebar-footer">
          <div>
            <p>Signed in as</p>
            <strong>{user?.username || "admin"}</strong>
          </div>
          <button className="admin-logout-btn" onClick={logout}>
            Logout
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
