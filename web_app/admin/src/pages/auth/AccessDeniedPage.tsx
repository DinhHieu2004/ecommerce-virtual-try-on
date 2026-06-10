import { useAdminAuth } from "../../context/AdminAuthContext";
import "./AdminLoginPage.css";

export function AccessDeniedPage() {
  const { bootstrapError, logout, refreshUser } = useAdminAuth();

  return (
    <div className="admin-access-shell">
      <div className="admin-access-card">
        <p className="admin-kicker">Access denied</p>
        <h1>Không có quyền ADMIN</h1>
        <p>{bootstrapError || "Tài khoản hiện tại không thể vào admin portal."}</p>
        <div className="admin-access-actions">
          <button onClick={() => void refreshUser()}>Thử lại</button>
          <button className="secondary" onClick={logout}>
            Đăng xuất
          </button>
        </div>
      </div>
    </div>
  );
}
