import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { authApi } from "../api/authApi";
import type { PasswordResetConfirmRequest } from "../api/authApi";

interface ResetPasswordFormProps {
  onSuccess: () => void;
}

export const ResetPasswordForm = ({ onSuccess }: ResetPasswordFormProps) => {
  const { t } = useTranslation();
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
      <div className="auth-status-panel">
        <p className="auth-status-message error">{t("auth.resetInvalidTokenLong")}</p>
      </div>
    );
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.password) {
      newErrors.password = t("auth.passwordRequired");
    } else if (formData.password.length < 8) {
      newErrors.password = t("auth.passwordMinLength");
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = t("auth.confirmPasswordRequired");
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = t("auth.passwordMismatch");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!validateForm()) return;

    setLoading(true);
    try {
      const response = await authApi.confirmPasswordReset({
        token,
        newPassword: formData.password,
      } as PasswordResetConfirmRequest);

      if (response.result) {
        setSuccessMessage(t("auth.passwordResetSuccess"));
        setFormData({ password: "", confirmPassword: "" });
        setTimeout(() => {
          onSuccess();
        }, 2000);
      } else if (response.message) {
        setErrors({ submit: response.message });
      } else {
        setErrors({
          submit: t("auth.invalidOrExpiredToken"),
        });
      }
    } catch (error) {
      setErrors({
        submit: t("auth.connectionError"),
      });
      console.error("Reset password error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="auth-form">
      <div className="form-group">
        <label htmlFor="password">{t("auth.newPassword")}</label>
        <input
          type="password"
          id="password"
          name="password"
          placeholder={t("auth.passwordMinPlaceholder")}
          value={formData.password}
          onChange={handleChange}
        />
        {errors.password && <span className="error-text">{errors.password}</span>}
        <small className="auth-help-text">{t("auth.passwordMinLength")}</small>
      </div>

      <div className="form-group">
        <label htmlFor="confirmPassword">{t("auth.confirmPassword")}</label>
        <input
          type="password"
          id="confirmPassword"
          name="confirmPassword"
          placeholder={t("auth.confirmPasswordPlaceholder")}
          value={formData.confirmPassword}
          onChange={handleChange}
        />
        {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
      </div>

      {successMessage && <div className="success-message">{successMessage}</div>}
      {errors.submit && <div className="error-message">{errors.submit}</div>}

      <button type="submit" className="submit-btn" disabled={loading}>
        {loading ? t("auth.processing") : t("auth.updatePassword")}
      </button>
    </form>
  );
};
