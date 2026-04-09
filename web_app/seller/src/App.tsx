import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { SellerPortalProvider, useSellerPortal } from "./context/SellerPortalContext";
import { DashboardLayout } from "./layouts/DashboardLayout";
import { AuthRequiredPage } from "./pages/auth/AuthRequiredPage";
import { DashboardHomePage } from "./pages/dashboard/DashboardHomePage";
import { CreateShopPage } from "./pages/onboarding/CreateShopPage";
import { ProductsPage } from "./pages/products/ProductsPage";
import { PromotionsPage } from "./pages/marketing/PromotionsPage";
import { FlashSalesPage } from "./pages/marketing/FlashSalesPage";
import { OrdersPage } from "./pages/orders/OrdersPage";
import { ShopPage } from "./pages/shop/ShopPage";
import "./App.css";

function SellerAppRoutes() {
  const {
    isAuthenticated,
    isBootstrapping,
    bootstrapError,
    shop,
    logout,
    refreshShop,
  } = useSellerPortal();

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="*" element={<AuthRequiredPage />} />
      </Routes>
    );
  }

  if (isBootstrapping) {
    return (
      <div className="app-state-screen">
        <div className="app-state-card">
          <p className="app-state-kicker">Seller Bootstrap</p>
          <h1>Dang kiem tra shop cua tai khoan hien tai...</h1>
          <p>Frontend dang goi vendor-service de quyet dinh vao dashboard hay tao shop.</p>
        </div>
      </div>
    );
  }

  if (bootstrapError) {
    return (
      <div className="app-state-screen">
        <div className="app-state-card">
          <p className="app-state-kicker">Khong the khoi tao seller portal</p>
          <h1>{bootstrapError}</h1>
          <p>Hay thu tai lai thong tin shop hoac dang xuat de dang nhap lai.</p>
          <div className="app-state-actions">
            <button onClick={() => void refreshShop()}>Thu lai</button>
            <button className="secondary" onClick={logout}>
              Dang xuat
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!shop) {
    return (
      <Routes>
        <Route path="/onboarding/create-shop" element={<CreateShopPage />} />
        <Route path="*" element={<Navigate to="/onboarding/create-shop" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardHomePage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/marketing" element={<Navigate to="/marketing/promotions" replace />} />
        <Route path="/marketing/promotions" element={<PromotionsPage />} />
        <Route path="/marketing/flash-sales" element={<FlashSalesPage />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/shop" element={<ShopPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <SellerPortalProvider>
      <BrowserRouter>
        <SellerAppRoutes />
      </BrowserRouter>
    </SellerPortalProvider>
  );
}
