import { useState } from "react";
import { useSellerPortal } from "../../context/SellerPortalContext";
import type { LoginRequest } from "../../features/auth/api";
import "./AuthRequiredPage.css";

export function AuthRequiredPage() {
  const { login } = useSellerPortal();
  const [formData, setFormData] = useState<LoginRequest>({
    username: "",
    password: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.username) {
      newErrors.username = "Tài khoản không được để trống";
    }

    if (!formData.password) {
      newErrors.password = "Mật khẩu không được để trống";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);
    setErrors({});

    try {
      await login({
        username: formData.username,
        password: formData.password,
        deviceInfo: "seller-web-app",
      });
    } catch (submitError) {
      const errorMessage =
        submitError instanceof Error ? submitError.message : "Đăng nhập thất bại. Vui lòng thử lại.";
      setErrors({ submit: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="seller-auth-shell">
      <section className="seller-auth-hero">
        <p className="eyebrow">Seller Center</p>
        <h1>Quản lý cửa hàng của bạn</h1>
        <p className="hero-copy">
          Đăng nhập vào Seller Center để quản lý sản phẩm, đơn hàng, khuyến mãi và tất cả các công cụ kinh doanh của bạn.
        </p>
        <div className="hero-points">
          <div>
            <strong>Sản phẩm</strong>
            <span>Thêm và quản lý danh sách sản phẩm của cửa hàng.</span>
          </div>
          <div>
            <strong>Đơn hàng</strong>
            <span>Xem chi tiết và xử lý đơn hàng từ khách hàng.</span>
          </div>
          <div>
            <strong>Khuyến mãi</strong>
            <span>Tạo chiến dịch khuyến mãi để tăng doanh số bán hàng.</span>
          </div>
        </div>
      </section>

      <section className="seller-auth-card">
        <div className="card-header">
          <p className="eyebrow">ShopX</p>
          <h2>Đăng nhập</h2>
          <p>Nhập thông tin tài khoản để tiếp tục</p>
        </div>

        <form className="seller-auth-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="username">Tài khoản</label>
            <input
              id="username"
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="Email hoặc username"
              autoComplete="username"
              className={errors.username ? "error" : ""}
            />
            {errors.username && <span className="field-error">{errors.username}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="password">Mật khẩu</label>
            <input
              id="password"
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Nhập mật khẩu"
              autoComplete="current-password"
              className={errors.password ? "error" : ""}
            />
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>

          {errors.submit && <p className="form-error">{errors.submit}</p>}

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>
        </form>
      </section>
    </div>
  );
}
