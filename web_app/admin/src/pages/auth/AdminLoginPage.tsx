import { useState, type ChangeEvent, type FormEvent } from "react";
import { useAdminAuth } from "../../context/AdminAuthContext";
import "./AdminLoginPage.css";

export function AdminLoginPage() {
  const { login } = useAdminAuth();
  const [formData, setFormData] = useState({ username: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await login({
        username: formData.username,
        password: formData.password,
        deviceInfo: "admin-web-app",
      });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Đăng nhập thất bại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-shell">
      <section className="admin-login-hero">
        <p className="admin-kicker">ShopX Admin</p>
        <h1>Quản lý khiếu nại sàn</h1>
        <p>
          Chỉ tài khoản có role <strong>ADMIN</strong> mới vào được trang này. Complaint là luồng API riêng, không phụ
          thuộc chat.
        </p>
      </section>

      <section className="admin-login-card">
        <h2>Đăng nhập Admin</h2>
        <form className="admin-login-form" onSubmit={handleSubmit}>
          <label>
            <span>Username</span>
            <input name="username" value={formData.username} onChange={handleChange} autoComplete="username" />
          </label>

          <label>
            <span>Password</span>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              autoComplete="current-password"
            />
          </label>

          {error ? <div className="admin-form-error">{error}</div> : null}

          <button type="submit" disabled={loading}>
            {loading ? "Đang xác thực..." : "Đăng nhập"}
          </button>
        </form>
      </section>
    </div>
  );
}
