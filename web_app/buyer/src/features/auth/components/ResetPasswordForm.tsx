import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { authApi } from "../api/authApi";
import type { PasswordResetConfirmRequest } from "../api/authApi";

interface ResetPasswordFormProps {
  onSuccess: () => void;
}

export const ResetPasswordForm = ({ onSuccess }: ResetPasswordFormProps) => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  if (!token) {
    return (
      <div style={{ textAlign: "center", padding: "20px" }}>
        <p style={{ color: "#c33" }}>
          Token không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu reset mật khẩu lại.
        </p>
      </div>
    );
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.password) {
      newErrors.password = "Mật khẩu không được để trống";
    } else if (formData.password.length < 8) {
      newErrors.password = "Mật khẩu phải có ít nhất 8 ký tự";
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Xác nhận mật khẩu không được để trống";
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Mật khẩu không khớp";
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);
    try {
      const response = await authApi.confirmPasswordReset({
        token,
        newPassword: formData.password,
      } as PasswordResetConfirmRequest);

      if (response.result) {
        setSuccessMessage("Mật khẩu đã được cập nhật thành công!");
        setFormData({ password: "", confirmPassword: "" });
        setTimeout(() => {
          onSuccess();
        }, 2000);
      } else {
        if (response.message) {
          setErrors({ submit: response.message });
        } else {
          setErrors({
            submit: "Token không hợp lệ hoặc đã hết hạn",
          });
        }
      }
    } catch (error) {
      setErrors({
        submit: "Lỗi kết nối. Vui lòng thử lại.",
      });
      console.error("Reset password error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="auth-form">
      <div className="form-group">
        <label htmlFor="password">Mật khẩu mới</label>
        <input
          type="password"
          id="password"
          name="password"
          placeholder="Tối thiểu 8 ký tự"
          value={formData.password}
          onChange={handleChange}
        />
        {errors.password && <span className="error-text">{errors.password}</span>}
        <small style={{ color: "#666", marginTop: "4px" }}>
          Mật khẩu phải có ít nhất 8 ký tự
        </small>
      </div>

      <div className="form-group">
        <label htmlFor="confirmPassword">Xác nhận mật khẩu</label>
        <input
          type="password"
          id="confirmPassword"
          name="confirmPassword"
          placeholder="Nhập lại mật khẩu"
          value={formData.confirmPassword}
          onChange={handleChange}
        />
        {errors.confirmPassword && (
          <span className="error-text">{errors.confirmPassword}</span>
        )}
      </div>

      {successMessage && (
        <div className="success-message">{successMessage}</div>
      )}

      {errors.submit && <div className="error-message">{errors.submit}</div>}

      <button type="submit" className="submit-btn" disabled={loading}>
        {loading ? "Đang xử lý..." : "Cập nhật mật khẩu"}
      </button>
    </form>
  );
};
