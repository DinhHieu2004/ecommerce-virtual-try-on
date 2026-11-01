import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { HomePage } from "./pages/home/HomePage";
import { ProductPage } from "./pages/product/ProductPage";
import { AuthPage } from "./pages/auth/AuthPage";
import { ProfilePage } from "./pages/profile/ProfilePage";
import { CartPage } from "./features/cart/components/CartPage";
import { OrderPage } from "./pages/order/OrderPage";
import { OrdersPage } from "./pages/order/OrdersPage";
import { OrderDetailPage } from "./pages/order/OrderDetailPage";
import { OrderSuccessPage } from "./pages/order/OrderSuccessPage";
import { RefundRequestPage } from "./pages/order/RefundRequestPage";
import { ComplaintPage } from "./pages/complaint/ComplaintPage";
import { ShopDetailPage } from "./pages/shop/ShopDetailPage";
import { SearchPage } from "./pages/search/SearchPage";
import { ChatDock, ChatProvider } from "./features/chat";
import { SiteWideDiscountProvider } from "./features/discounts/SiteWideDiscountProvider";

export default function App() {
  return (
    <SiteWideDiscountProvider>
      <ChatProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/product/:id" element={<ProductPage />} />
            <Route path="/shop/:shopId" element={<ShopDetailPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/auth/verify" element={<AuthPage />} />
            <Route path="/auth/reset-password" element={<AuthPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/order" element={<OrderPage />} />
            <Route path="/order/success" element={<OrderSuccessPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/orders/:id" element={<OrderDetailPage />} />
            <Route path="/orders/:orderId/refund/:orderItemId" element={<RefundRequestPage />} />
            <Route path="/complaints" element={<ComplaintPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <ChatDock />
        </BrowserRouter>
      </ChatProvider>
    </SiteWideDiscountProvider>
  );
}
