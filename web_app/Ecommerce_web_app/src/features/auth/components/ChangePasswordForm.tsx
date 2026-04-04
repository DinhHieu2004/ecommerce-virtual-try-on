import { useState } from "react";
import { authApi, getAccessToken } from "../api/authApi";
import type { ChangePasswordRequest } from "../api/authApi";
interface ChangePasswordFormProps {
  onSuccess: () => void;
}

export const ChangePasswordForm = ({ onSuccess }: ChangePasswordFormProps) => {
  const [formData, setFormData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.currentPassword) {
      newErrors.currentPassword = "Mật khẩu hiện tại không được để trống";
    }

    if (!formData.newPassword) {
      newErrors.newPassword = "Mật khẩu mới không được để trống";
    } else if (formData.newPassword.length < 8) {
      newErrors.newPassword = "Mật khẩu mới phải có ít nhất 8 ký tự";
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Xác nhận mật khẩu không được để trống";
    } else if (formData.newPassword !== formData.confirmPassword) {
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
      const token = getAccessToken();
      if (!token) {
        setErrors({ submit: "Bạn cần đăng nhập để thay đổi mật khẩu" });
        setLoading(false);
        return;
      }

      const response = await authApi.changePassword(token, {
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      } as ChangePasswordRequest);

      if (response.result) {
        setSuccessMessage("Mật khẩu đã được cập nhật thành công!");
        setFormData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
        setTimeout(() => {
          onSuccess();
        }, 2000);
      } else {
        if (response.message) {
          setErrors({ submit: response.message });
        } else {
          setErrors({
            submit: "Không thể cập nhật mật khẩu. Vui lòng thử lại.",
          });
        }
      }
    } catch (error) {
      setErrors({
        submit: "Lỗi kết nối. Vui lòng thử lại.",
      });
      console.error("Change password error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="auth-form">
      <div className="form-group">
        <label htmlFor="currentPassword">Mật khẩu hiện tại</label>
        <input
          type="password"
          id="currentPassword"
          name="currentPassword"
          placeholder="Nhập mật khẩu hiện tại"
          value={formData.currentPassword}
          onChange={handleChange}
        />
        {errors.currentPassword && (
          <span className="error-text">{errors.currentPassword}</span>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="newPassword">Mật khẩu mới</label>
        <input
          type="password"
          id="newPassword"
          name="newPassword"
          placeholder="Tối thiểu 8 ký tự"
          value={formData.newPassword}
          onChange={handleChange}
        />
        {errors.newPassword && (
          <span className="error-text">{errors.newPassword}</span>
        )}
        <small style={{ color: "#666", marginTop: "4px" }}>
          Mật khẩu phải có ít nhất 8 ký tự
        </small>
      </div>

      <div className="form-group">
        <label htmlFor="confirmPassword">Xác nhận mật khẩu mới</label>
        <input
          type="password"
          id="confirmPassword"
          name="confirmPassword"
          placeholder="Nhập lại mật khẩu mới"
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
