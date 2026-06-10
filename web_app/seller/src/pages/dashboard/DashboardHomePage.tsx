import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { LanguageSwitcher } from "../../components/LanguageSwitcher";
import { TranslationSample } from "../../components/TranslationSample";
import { useSellerPortal } from "../../context/SellerPortalContext";
import "./DashboardHomePage.css";

export function DashboardHomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { shop } = useSellerPortal();

  const createdDate = shop?.createdAt ? new Date(shop.createdAt).toLocaleDateString("vi-VN") : "--";
  const fallbackName = shop?.name ?? t("layout.defaultSeller");

  return (
    <div className="seller-home">
      <section className="seller-home-hero">
        <div>
          <p className="section-kicker">{t("dashboard.kicker")}</p>
          <h1>{t("dashboard.title", { name: fallbackName })}</h1>
          <p>{t("dashboard.description")}</p>
        </div>

        <div className="hero-actions">
          <button onClick={() => navigate("/products")}>{t("dashboard.manageProducts")}</button>
          <button className="ghost" onClick={() => navigate("/shop")}>
            {t("dashboard.viewShop")}
          </button>
          <LanguageSwitcher />
        </div>
      </section>

      <TranslationSample name={fallbackName} />

      <section className="seller-home-grid">
        <article className="overview-card accent">
          <span>{t("dashboard.shopStatus")}</span>
          <strong>{shop?.status ?? "ACTIVE"}</strong>
          <p>{t("dashboard.shopStatusDescription")}</p>
        </article>
        <article className="overview-card">
          <span>{t("dashboard.shopCode")}</span>
          <strong>{shop?.shopId ?? t("common.notAvailable")}</strong>
          <p>{t("dashboard.shopCodeDescription")}</p>
        </article>
        <article className="overview-card">
          <span>{t("dashboard.createdDate")}</span>
          <strong>{createdDate}</strong>
          <p>{t("dashboard.createdDateDescription")}</p>
        </article>
      </section>

      <section className="next-step-panel">
        <div>
          <p className="section-kicker">{t("dashboard.firstStep")}</p>
          <h2>{t("dashboard.flowsTitle")}</h2>
        </div>
        <div className="next-step-list">
          <div>
            <strong>{t("dashboard.flowLoginTitle")}</strong>
            <p>{t("dashboard.flowLoginDescription")}</p>
          </div>
          <div>
            <strong>{t("dashboard.flowShopTitle")}</strong>
            <p>{t("dashboard.flowShopDescription")}</p>
          </div>
          <div>
            <strong>{t("dashboard.flowProductsTitle")}</strong>
            <p>{t("dashboard.flowProductsDescription")}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
