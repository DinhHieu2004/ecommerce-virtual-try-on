import { useTranslation } from "react-i18next";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { SellerPortalProvider, useSellerPortal } from "./context/SellerPortalContext";
import { DashboardLayout } from "./layouts/DashboardLayout";
import { AuthRequiredPage } from "./pages/auth/AuthRequiredPage";
import { DashboardHomePage } from "./pages/dashboard/DashboardHomePage";
import { FlashSalesPage } from "./pages/marketing/FlashSalesPage";
import { CollectionsPage } from "./pages/marketing/CollectionsPage";
import { PromotionsPage } from "./pages/marketing/PromotionsPage";
import { CreateShopPage } from "./pages/onboarding/CreateShopPage";
import { OrdersPage } from "./pages/orders/OrdersPage";
import { ReturnRequestDetailPage } from "./pages/returns/ReturnRequestDetailPage";
import { ReturnRequestsPage } from "./pages/returns/ReturnRequestsPage";
import { CreateProductPage } from "./pages/products/CreateProductPage";
import { ProductDetailPage } from "./pages/products/ProductDetailPage";
import { ProductEditPage } from "./pages/products/ProductEditPage";
import { ProductsPage } from "./pages/products/ProductsPage";
import { ShopPage } from "./pages/shop/ShopPage";
import { ChatProvider } from "./features/chat";
import "./App.css";

function SellerAppRoutes() {
  const { t } = useTranslation();
  const { isAuthenticated, isBootstrapping, bootstrapError, shop, logout, refreshShop } =
    useSellerPortal();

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
          <p className="app-state-kicker">{t("app.bootstrapTitle")}</p>
          <h1>{t("app.bootstrapChecking")}</h1>
          <p>{t("app.bootstrapDescription")}</p>
        </div>
      </div>
    );
  }

  if (bootstrapError) {
    return (
      <div className="app-state-screen">
        <div className="app-state-card">
          <p className="app-state-kicker">{t("app.bootstrapErrorTitle")}</p>
          <h1>{bootstrapError}</h1>
          <p>{t("app.bootstrapErrorDescription")}</p>
          <div className="app-state-actions">
            <button onClick={() => void refreshShop()}>{t("common.retry")}</button>
            <button className="secondary" onClick={logout}>
              {t("logout")}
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
        <Route path="/products/new" element={<CreateProductPage />} />
        <Route path="/products/:productId" element={<ProductDetailPage />} />
        <Route path="/products/:productId/edit" element={<ProductEditPage />} />
        <Route path="/marketing" element={<Navigate to="/marketing/promotions" replace />} />
        <Route path="/marketing/promotions" element={<PromotionsPage />} />
        <Route path="/marketing/flash-sales" element={<FlashSalesPage />} />
        <Route path="/marketing/collections" element={<CollectionsPage />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/returns" element={<ReturnRequestsPage />} />
        <Route path="/returns/:id" element={<ReturnRequestDetailPage />} />
        <Route path="/shop" element={<ShopPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <SellerPortalProvider>
      <ChatProvider>
        <BrowserRouter>
          <SellerAppRoutes />
        </BrowserRouter>
      </ChatProvider>
    </SellerPortalProvider>
  );
}
