import "./MarketingPage.css";
import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FlashSalesTab } from "../../features/marketing/components/FlashSalesTab";
import { useSellerPortal } from "../../context/SellerPortalContext";

export const FlashSalesPage = () => {
  const { t } = useTranslation();
  const { shop } = useSellerPortal();

  if (!shop?.shopId) {
    return <div className="marketing-page-shell"><div className="marketing-state">{t("app.bootstrapChecking")}</div></div>;
  }

  return (
    <div className="marketing-page-shell">
      <section className="marketing-hero">
        <div>
          <p className="marketing-kicker">{t("marketing.kicker")}</p>
          <h1>{t("marketing.flashSales.title")}</h1>
          <p>{t("marketing.flashSales.description")}</p>
        </div>
        <div className="hero-badge">{t("common.shopId")} {shop.shopId}</div>
      </section>

      <nav className="marketing-nav">
        <NavLink className={({ isActive }) => `marketing-nav-link${isActive ? " active" : ""}`} to="/marketing/promotions">
          {t("marketing.navPromotion")}
        </NavLink>
        <NavLink className={({ isActive }) => `marketing-nav-link${isActive ? " active" : ""}`} to="/marketing/flash-sales">
          {t("marketing.navFlashSale")}
        </NavLink>
        <NavLink className={({ isActive }) => `marketing-nav-link${isActive ? " active" : ""}`} to="/marketing/collections">
          {t("marketing.navCollections", { defaultValue: "Bo suu tap" })}
        </NavLink>
      </nav>

      <FlashSalesTab shopId={shop.shopId} />
    </div>
  );
};
