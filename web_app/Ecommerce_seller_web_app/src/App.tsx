import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { DashboardLayout } from "./layouts/DashboardLayout";
import { ProductsPage } from "./pages/products/ProductsPage";
import { MarketingPage } from "./pages/marketing/MarketingPage";
import { OrdersPage } from "./pages/orders/OrdersPage";
import { ShopPage } from "./pages/shop/ShopPage";
import "./App.css";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<Navigate to="/products" replace />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/marketing" element={<MarketingPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/shop" element={<ShopPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
