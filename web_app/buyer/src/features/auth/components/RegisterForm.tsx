import { useState } from "react";
import { useTranslation } from "react-i18next";
import { authApi } from "../api/authApi";
import type { RegisterRequest } from "../api/authApi";

interface RegisterFormProps {
  onSuccess: () => void;
  onSwitchToLogin: () => void;
}

export const RegisterForm = ({ onSuccess, onSwitchToLogin }: RegisterFormProps) => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState<RegisterRequest>({ email: "", password: "", fullName: "", phone: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.email) newErrors.email = t("auth.required", { field: t("auth.email") });
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = t("auth.invalidEmail");
    if (!formData.password) newErrors.password = t("auth.required", { field: t("auth.password") });
    else if (formData.password.length < 8) newErrors.password = t("auth.passwordMinHelp");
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
      const response = await authApi.register(formData);
      if (response.result) {
        setSuccessMessage(t("auth.registerVerifySuccess"));
        setFormData({ email: "", password: "", fullName: "", phone: "" });
        setTimeout(() => {
          onSuccess();
          onSwitchToLogin();
        }, 2000);
      } else if (response.errors) {
        const formattedErrors: Record<string, string> = {};
        Object.entries(response.errors).forEach(([key, value]) => {
          formattedErrors[key] = Array.isArray(value) ? value[0] : String(value);
        });
        setErrors(formattedErrors);
      } else if (response.message) {
        setErrors({ submit: response.message });
      }
    } catch (error) {
      setErrors({ submit: t("auth.connectionError") });
      console.error("Register error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="auth-form">
      {successMessage && <div className="success-message">{successMessage}</div>}

      <div className="form-group">
        <label htmlFor="email">{t("auth.email")} *</label>
        <input type="email" id="email" name="email" placeholder={t("auth.emailPlaceholder")} value={formData.email} onChange={handleChange} />
        {errors.email && <span className="error-text">{errors.email}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="fullName">{t("auth.fullName")}</label>
        <input type="text" id="fullName" name="fullName" placeholder={t("auth.fullNamePlaceholder")} value={formData.fullName} onChange={handleChange} />
      </div>

      <div className="form-group">
        <label htmlFor="phone">{t("auth.phone")}</label>
        <input type="tel" id="phone" name="phone" placeholder={t("auth.phonePlaceholder")} value={formData.phone} onChange={handleChange} />
      </div>

      <div className="form-group">
        <label htmlFor="password">{t("auth.password")} *</label>
        <input type="password" id="password" name="password" placeholder={t("auth.newPasswordPlaceholder")} value={formData.password} onChange={handleChange} />
        {errors.password && <span className="error-text">{errors.password}</span>}
        <small className="auth-help-text">{t("auth.passwordMinHelp")}</small>
      </div>

      {errors.submit && <div className="error-message">{errors.submit}</div>}

      <button type="submit" className="submit-btn" disabled={loading}>
        {loading ? t("auth.processing") : t("auth.signup")}
      </button>

      <div className="auth-switch">
        <p>
          {t("auth.haveAccount")}{" "}
          <button type="button" onClick={onSwitchToLogin} className="switch-btn">
            {t("auth.login")}
          </button>
        </p>
      </div>
    </form>
  );
};
