import { useState } from "react";
import { useTranslation } from "react-i18next";
import { authApi } from "../api/authApi";
import type { PasswordResetRequest } from "../api/authApi";

interface ForgotPasswordFormProps {
  onSuccess: () => void;
  onBackToLogin: () => void;
}

export const ForgotPasswordForm = ({ onSuccess, onBackToLogin }: ForgotPasswordFormProps) => {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!email) newErrors.email = t("auth.required", { field: t("auth.email") });
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = t("auth.invalidEmail");
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const response = await authApi.requestPasswordReset({ email } as PasswordResetRequest);
      setSuccessMessage(response.result ? t("auth.resetSent") : t("auth.resetSentSafe"));
      setEmail("");
      if (response.result) {
        setTimeout(() => {
          onSuccess();
          onBackToLogin();
        }, 3000);
      }
    } catch (error) {
      setErrors({ submit: t("auth.connectionError") });
      console.error("Password reset request error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="auth-form">
      <div className="form-group">
        <label htmlFor="email">{t("auth.email")}</label>
        <input
          type="email"
          id="email"
          placeholder={t("auth.emailPlaceholder")}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (errors.email) {
              setErrors((prev) => {
                const next = { ...prev };
                delete next.email;
                return next;
              });
            }
          }}
        />
        {errors.email && <span className="error-text">{errors.email}</span>}
      </div>

      {successMessage && <div className="success-message">{successMessage}</div>}
      {errors.submit && <div className="error-message">{errors.submit}</div>}

      <button type="submit" className="submit-btn" disabled={loading}>
        {loading ? t("auth.processing") : t("auth.sendReset")}
      </button>

      <div className="auth-switch">
        <p>
          <button type="button" onClick={onBackToLogin} className="switch-btn">
            {t("auth.backToLogin")}
          </button>
        </p>
      </div>
    </form>
  );
};
