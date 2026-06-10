import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AdminAuthProvider, useAdminAuth } from "./context/AdminAuthContext";
import { AdminLayout } from "./layouts/AdminLayout";
import { AccessDeniedPage } from "./pages/auth/AccessDeniedPage";
import { AdminLoginPage } from "./pages/auth/AdminLoginPage";
import { AdminDashboardPage } from "./pages/dashboard/AdminDashboardPage";
import { ComplaintsPage } from "./pages/complaints/ComplaintsPage";
import { ComplaintDetailPage } from "./pages/complaints/ComplaintDetailPage";
import { UsersPage } from "./pages/users/UsersPage";
import { UserDetailPage } from "./pages/users/UserDetailPage";
import { OrdersPage } from "./pages/orders/OrdersPage";
import { OrderDetailPage } from "./pages/orders/OrderDetailPage";
import { ReviewsPage } from "./pages/reviews/ReviewsPage";
import { CategoriesPage } from "./pages/categories/CategoriesPage";
import { CategoryDetailPage } from "./pages/categories/CategoryDetailPage";
import { DiscountsPage } from "./pages/discounts/DiscountsPage";
import { VouchersPage } from "./pages/vouchers/VouchersPage";
import { NotificationsPage } from "./pages/notifications/NotificationsPage";
import { BannersPage } from "./pages/banners/BannersPage";
import "./index.css";

function AdminRoutes() {
  const { isAuthenticated, isBootstrapping, bootstrapError } = useAdminAuth();

  if (isBootstrapping) {
    return (
      <div className="admin-state-screen">
        <div className="admin-state-card">
          <p className="admin-kicker">Checking admin access</p>
          <h1>Dang xac thuc quyen ADMIN...</h1>
        </div>
      </div>
    );
  }

  if (bootstrapError) {
    return <AccessDeniedPage />;
  }

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="*" element={<AdminLoginPage />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<AdminDashboardPage />} />
        <Route path="/users" element={<UsersPage />} />
        <Route path="/users/:id" element={<UserDetailPage />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/orders/:id" element={<OrderDetailPage />} />
        <Route path="/reviews" element={<ReviewsPage />} />
        <Route path="/categories" element={<CategoriesPage />} />
        <Route path="/categories/:id" element={<CategoryDetailPage />} />
        <Route path="/discounts" element={<DiscountsPage />} />
        <Route path="/promotions" element={<Navigate to="/discounts" replace />} />
        <Route path="/vouchers" element={<VouchersPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/banners" element={<BannersPage />} />
        <Route path="/complaints" element={<ComplaintsPage />} />
        <Route path="/complaints/:id" element={<ComplaintDetailPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AdminAuthProvider>
      <BrowserRouter>
        <AdminRoutes />
      </BrowserRouter>
    </AdminAuthProvider>
  );
}
