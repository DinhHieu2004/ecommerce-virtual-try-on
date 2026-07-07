import { useTranslation } from "react-i18next";
import { useAdminAuth } from "../../context/AdminAuthContext";
import "./AdminLoginPage.css";

export function AccessDeniedPage() {
  const { t } = useTranslation();
  const { bootstrapError, logout, refreshUser } = useAdminAuth();

  return (
    <div className="admin-access-shell">
      <div className="admin-access-card">
        <p className="admin-kicker">{t("auth.accessDenied")}</p>
        <h1>{t("auth.accessDeniedTitle")}</h1>
        <p>{bootstrapError || t("auth.accessDeniedMessage")}</p>
        <div className="admin-access-actions">
          <button onClick={() => void refreshUser()}>{t("common.retry")}</button>
          <button className="secondary" onClick={logout}>
            {t("common.logout")}
          </button>
        </div>
      </div>
    </div>
  );
}
