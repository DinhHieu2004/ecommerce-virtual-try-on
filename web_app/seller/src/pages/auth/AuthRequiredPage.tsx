import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSellerPortal } from "../../context/SellerPortalContext";
import type { LoginRequest } from "../../features/auth/api";
import "./AuthRequiredPage.css";

export function AuthRequiredPage() {
  const { t } = useTranslation();
  const { login } = useSellerPortal();
  const [formData, setFormData] = useState<LoginRequest>({
    username: "",
    password: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const validateForm = (): boolean => {
    const nextErrors: Record<string, string> = {};

    if (!formData.username) {
      nextErrors.username = t("auth.usernameRequired");
    }

    if (!formData.password) {
      nextErrors.password = t("auth.passwordRequired");
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => {
        const nextErrors = { ...prev };
        delete nextErrors[name];
        return nextErrors;
      });
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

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
      setErrors({
        submit: submitError instanceof Error ? submitError.message : t("auth.loginFailed"),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="seller-auth-shell">
      <section className="seller-auth-hero">
        <p className="eyebrow">{t("auth.eyebrow")}</p>
        <h1>{t("auth.title")}</h1>
        <p className="hero-copy">{t("auth.description")}</p>
        <div className="hero-points">
          <div>
            <strong>{t("auth.featureProducts")}</strong>
            <span>{t("auth.featureProductsDescription")}</span>
          </div>
          <div>
            <strong>{t("auth.featureOrders")}</strong>
            <span>{t("auth.featureOrdersDescription")}</span>
          </div>
          <div>
            <strong>{t("auth.featureMarketing")}</strong>
            <span>{t("auth.featureMarketingDescription")}</span>
          </div>
        </div>
      </section>

      <section className="seller-auth-card">
        <div className="card-header">
          <p className="eyebrow">{t("auth.cardEyebrow")}</p>
          <h2>{t("auth.cardTitle")}</h2>
          <p>{t("auth.cardDescription")}</p>
        </div>

        <form className="seller-auth-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="username">{t("auth.username")}</label>
            <input
              id="username"
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder={t("auth.usernamePlaceholder")}
              autoComplete="username"
              className={errors.username ? "error" : ""}
            />
            {errors.username && <span className="field-error">{errors.username}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="password">{t("auth.password")}</label>
            <input
              id="password"
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder={t("auth.passwordPlaceholder")}
              autoComplete="current-password"
              className={errors.password ? "error" : ""}
            />
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>

          {errors.submit && <p className="form-error">{errors.submit}</p>}

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? t("auth.loggingIn") : t("login")}
          </button>
        </form>
      </section>
    </div>
  );
}
