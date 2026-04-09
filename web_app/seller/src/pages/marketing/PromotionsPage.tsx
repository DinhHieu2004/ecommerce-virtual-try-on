import "./MarketingPage.css";
import { NavLink } from "react-router-dom";
import { PromotionsTab } from "../../features/marketing/components/PromotionsTab";
import { useSellerPortal } from "../../context/SellerPortalContext";

export const PromotionsPage = () => {
  const { shop } = useSellerPortal();

  if (!shop?.shopId) {
    return <div className="marketing-page-shell"><div className="marketing-state">Dang tai thong tin shop...</div></div>;
  }

  return (
    <div className="marketing-page-shell">
      <section className="marketing-hero">
        <div>
          <p className="marketing-kicker">Kenh marketing</p>
          <h1>Quan ly giam gia cua shop</h1>
          <p>Dong bo lai API promotion-service va UI seller de seller thao tac nhanh hon.</p>
        </div>
        <div className="hero-badge">Shop ID: {shop.shopId}</div>
      </section>

      <nav className="marketing-nav">
        <NavLink className={({ isActive }) => `marketing-nav-link${isActive ? " active" : ""}`} to="/marketing/promotions">
          Khuyen mai
        </NavLink>
        <NavLink className={({ isActive }) => `marketing-nav-link${isActive ? " active" : ""}`} to="/marketing/flash-sales">
          Flash sale
        </NavLink>
      </nav>

      <PromotionsTab shopId={shop.shopId} />
    </div>
  );
};
