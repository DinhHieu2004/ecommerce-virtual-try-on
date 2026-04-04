import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { HomePage } from "./pages/home/HomePage";
import { ProductPage } from "./pages/product/ProductPage";
import { AuthPage } from "./pages/auth/AuthPage";
import { ProfilePage } from "./pages/profile/ProfilePage";
import { CartPage } from "./features/cart/components/CartPage";
import { OrderPage } from "./pages/order/OrderPage";
import { OrdersPage } from "./pages/order/OrdersPage";
import { OrderDetailPage } from "./pages/order/OrderDetailPage";
import { useState } from "react";

export default function App() {
  const [selectedProductId, setSelectedProductId] = useState<string>("1");

  const handleProductClick = (productId: string) => {
    setSelectedProductId(productId);
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <HomePage onProductClick={handleProductClick} />
          }
        />
        <Route
          path="/product/:id"
          element={
            <ProductPage productId={selectedProductId} />
          }
        />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/auth/verify" element={<AuthPage />} />
        <Route path="/auth/reset-password" element={<AuthPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/order" element={<OrderPage />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/orders/:id" element={<OrderDetailPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
