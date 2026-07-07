import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { authApi, saveAuthData } from "../api/authApi";
import type { LoginRequest } from "../api/authApi";
import { useAuth } from "../../../context/AuthContext";

interface LoginFormProps {
  onSuccess: () => void;
  onSwitchToRegister: () => void;
  onForgotPassword: () => void;
}

export const LoginForm = ({ onSwitchToRegister, onForgotPassword }: LoginFormProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [formData, setFormData] = useState<LoginRequest>({ username: "", password: "" });
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.password) newErrors.password = t("auth.required", { field: t("auth.password") });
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
      const response = await authApi.login(formData);
      if (response.code === 1000 && response.result) {
        saveAuthData(response.result);
        await login(response.result.token);
        if (rememberMe) localStorage.setItem("rememberEmail", formData.username);
        else localStorage.removeItem("rememberEmail");
        alert(t("auth.loginSuccess"));
        navigate("/");
      } else if (response.errors) {
        const formattedErrors: Record<string, string> = {};
        Object.entries(response.errors).forEach(([key, value]) => {
          formattedErrors[key] = Array.isArray(value) ? value[0] : String(value);
        });
        setErrors(formattedErrors);
      } else {
        setErrors({ submit: response.message || t("auth.loginInvalid") });
      }
    } catch (error) {
      setErrors({ submit: t("auth.connectionError") });
      console.error("Login error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="auth-form">
      <div className="form-group">
        <label htmlFor="username">{t("auth.username")}</label>
        <input type="text" id="username" name="username" placeholder={t("auth.usernamePlaceholder")} value={formData.username} onChange={handleChange} />
        {errors.username && <span className="error-text">{errors.username}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="password">{t("auth.password")}</label>
        <input type="password" id="password" name="password" placeholder={t("auth.passwordPlaceholder")} value={formData.password} onChange={handleChange} />
        {errors.password && <span className="error-text">{errors.password}</span>}
      </div>

      <div className="auth-form-row">
        <label className="auth-remember">
          <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} />
          {t("auth.rememberMe")}
        </label>
        <button type="button" onClick={onForgotPassword} className="switch-btn auth-link-btn">
          {t("auth.forgotPassword")}
        </button>
      </div>

      {errors.submit && <div className="error-message">{errors.submit}</div>}

      <button type="submit" className="submit-btn" disabled={loading}>
        {loading ? t("auth.processing") : t("auth.login")}
      </button>

      <div className="auth-switch">
        <p>
          {t("auth.noAccount")}{" "}
          <button type="button" onClick={onSwitchToRegister} className="switch-btn">
            {t("auth.registerNow")}
          </button>
        </p>
      </div>
    </form>
  );
};
