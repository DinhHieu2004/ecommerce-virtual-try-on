import { useState, type ChangeEvent, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useAdminAuth } from "../../context/AdminAuthContext";
import "./AdminLoginPage.css";

export function AdminLoginPage() {
  const { t } = useTranslation();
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
      setError(submitError instanceof Error ? submitError.message : t("auth.loginFailed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-shell">
      <section className="admin-login-hero">
        <p className="admin-kicker">ShopX Admin</p>
        <h1>{t("auth.loginHeroTitle")}</h1>
        <p>{t("auth.loginHeroCopy")}</p>
      </section>

      <section className="admin-login-card">
        <h2>{t("auth.loginTitle")}</h2>
        <form className="admin-login-form" onSubmit={handleSubmit}>
          <label>
            <span>{t("common.username")}</span>
            <input name="username" value={formData.username} onChange={handleChange} autoComplete="username" />
          </label>

          <label>
            <span>{t("common.password")}</span>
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
            {loading ? t("auth.authenticating") : t("auth.login")}
          </button>
        </form>
      </section>
    </div>
  );
}
