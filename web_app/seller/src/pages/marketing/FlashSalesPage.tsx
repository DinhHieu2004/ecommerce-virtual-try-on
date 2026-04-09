import "./MarketingPage.css";
import { NavLink } from "react-router-dom";
import { FlashSalesTab } from "../../features/marketing/components/FlashSalesTab";
import { useSellerPortal } from "../../context/SellerPortalContext";

export const FlashSalesPage = () => {
  const { shop } = useSellerPortal();

  if (!shop?.shopId) {
    return <div className="marketing-page-shell"><div className="marketing-state">Dang tai thong tin shop...</div></div>;
  }

  return (
    <div className="marketing-page-shell">
      <section className="marketing-hero">
        <div>
          <p className="marketing-kicker">Kenh marketing</p>
          <h1>Quan ly flash sale cua shop</h1>
          <p>Form da duoc dua ve dung contract promotion-service va product-service.</p>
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

      <FlashSalesTab shopId={shop.shopId} />
    </div>
  );
};
