import { useState } from "react";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { authApi, getAccessToken } from "../api/authApi";
import type { ChangePasswordRequest } from "../api/authApi";

interface ChangePasswordFormProps {
  onSuccess: () => void;
}

export const ChangePasswordForm = ({ onSuccess }: ChangePasswordFormProps) => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.currentPassword) newErrors.currentPassword = t("auth.required", { field: t("auth.currentPassword") });
    if (!formData.newPassword) newErrors.newPassword = t("auth.required", { field: t("auth.newPassword") });
    else if (formData.newPassword.length < 8) newErrors.newPassword = t("auth.passwordMinHelp");
    if (!formData.confirmPassword) newErrors.confirmPassword = t("auth.required", { field: t("auth.confirmNewPassword") });
    else if (formData.newPassword !== formData.confirmPassword) newErrors.confirmPassword = t("auth.passwordMismatch");
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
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
      const token = getAccessToken();
      if (!token) {
        setErrors({ submit: t("auth.loginRequiredPassword") });
        setLoading(false);
        return;
      }

      const response = await authApi.changePassword(token, {
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      } as ChangePasswordRequest);

      if (response.code === 1000) {
        setSuccessMessage(t("auth.passwordUpdated"));
        setFormData({ currentPassword: "", newPassword: "", confirmPassword: "" });
        setTimeout(() => onSuccess(), 2000);
      } else {
        setErrors({ submit: response.message || t("auth.updatePasswordError") });
      }
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message || t("auth.updatePasswordError")
        : t("auth.connectionError");
      setErrors({ submit: message });
      console.error("Change password error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="auth-form">
      <div className="form-group">
        <label htmlFor="currentPassword">{t("auth.currentPassword")}</label>
        <input type="password" id="currentPassword" name="currentPassword" placeholder={t("auth.currentPasswordPlaceholder")} value={formData.currentPassword} onChange={handleChange} />
        {errors.currentPassword && <span className="error-text">{errors.currentPassword}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="newPassword">{t("auth.newPassword")}</label>
        <input type="password" id="newPassword" name="newPassword" placeholder={t("auth.newPasswordPlaceholder")} value={formData.newPassword} onChange={handleChange} />
        {errors.newPassword && <span className="error-text">{errors.newPassword}</span>}
        <small style={{ color: "#666", marginTop: "4px" }}>{t("auth.passwordMinHelp")}</small>
      </div>

      <div className="form-group">
        <label htmlFor="confirmPassword">{t("auth.confirmNewPassword")}</label>
        <input type="password" id="confirmPassword" name="confirmPassword" placeholder={t("auth.confirmNewPasswordPlaceholder")} value={formData.confirmPassword} onChange={handleChange} />
        {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
      </div>

      {successMessage && <div className="success-message">{successMessage}</div>}
      {errors.submit && <div className="error-message">{errors.submit}</div>}

      <button type="submit" className="submit-btn" disabled={loading}>
        {loading ? t("auth.processing") : t("profile.changePassword")}
      </button>
    </form>
  );
};
