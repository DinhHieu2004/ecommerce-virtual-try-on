import type { ReactElement } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AdminAuthProvider, useAdminAuth } from "./context/AdminAuthContext";
import { PERMISSIONS, hasAnyPermission } from "./features/auth/permissions";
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
import { ShopsPage } from "./pages/shops/ShopsPage";
import { CategoriesPage } from "./pages/categories/CategoriesPage";
import { CategoryDetailPage } from "./pages/categories/CategoryDetailPage";
import { DiscountsPage } from "./pages/discounts/DiscountsPage";
import { PromotionsPage } from "./pages/promotions/PromotionsPage";
import { CollectionsPage } from "./pages/collections/CollectionsPage";
import { VouchersPage } from "./pages/vouchers/VouchersPage";
import { NotificationsPage } from "./pages/notifications/NotificationsPage";
import { BannersPage } from "./pages/banners/BannersPage";
import { HomeContentPage } from "./pages/home-content/HomeContentPage";
import { RolesPage } from "./pages/roles/RolesPage";
import "./index.css";

function PermissionRoute({ permissions, children }: { permissions: string[]; children: ReactElement }) {
  const { user } = useAdminAuth();

  if (!hasAnyPermission(user, permissions)) {
    return <AccessDeniedPage />;
  }

  return children;
}

function AdminRoutes() {
  const { t } = useTranslation();
  const { isAuthenticated, isBootstrapping, bootstrapError, user } = useAdminAuth();

  if (isBootstrapping) {
    return (
      <div className="admin-state-screen">
        <div className="admin-state-card">
          <p className="admin-kicker">{t("auth.checkingAccess")}</p>
          <h1>{t("auth.checkingAccessTitle")}</h1>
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
        <Route path="/" element={<Navigate to={firstAllowedPath(user)} replace />} />
        <Route path="/dashboard" element={<PermissionRoute permissions={[PERMISSIONS.DASHBOARD_VIEW]}><AdminDashboardPage /></PermissionRoute>} />
        <Route path="/users" element={<PermissionRoute permissions={[PERMISSIONS.USER_VIEW]}><UsersPage /></PermissionRoute>} />
        <Route path="/users/:id" element={<PermissionRoute permissions={[PERMISSIONS.USER_VIEW]}><UserDetailPage /></PermissionRoute>} />
        <Route path="/orders" element={<PermissionRoute permissions={[PERMISSIONS.ORDER_VIEW]}><OrdersPage /></PermissionRoute>} />
        <Route path="/orders/:id" element={<PermissionRoute permissions={[PERMISSIONS.ORDER_VIEW]}><OrderDetailPage /></PermissionRoute>} />
        <Route path="/shops" element={<PermissionRoute permissions={[PERMISSIONS.SHOP_VIEW]}><ShopsPage /></PermissionRoute>} />
        <Route path="/reviews" element={<PermissionRoute permissions={[PERMISSIONS.REVIEW_VIEW]}><ReviewsPage /></PermissionRoute>} />
        <Route path="/categories" element={<PermissionRoute permissions={[PERMISSIONS.PRODUCT_VIEW]}><CategoriesPage /></PermissionRoute>} />
        <Route path="/categories/:id" element={<PermissionRoute permissions={[PERMISSIONS.PRODUCT_VIEW]}><CategoryDetailPage /></PermissionRoute>} />
        <Route path="/shop-promotions" element={<PermissionRoute permissions={[PERMISSIONS.PROMOTION_VIEW]}><PromotionsPage /></PermissionRoute>} />
        <Route path="/sitewide-discounts" element={<PermissionRoute permissions={[PERMISSIONS.PROMOTION_VIEW]}><DiscountsPage /></PermissionRoute>} />
        <Route path="/promotions" element={<Navigate to="/shop-promotions" replace />} />
        <Route path="/discounts" element={<Navigate to="/sitewide-discounts" replace />} />
        <Route path="/collections" element={<PermissionRoute permissions={[PERMISSIONS.PROMOTION_VIEW]}><CollectionsPage /></PermissionRoute>} />
        <Route path="/vouchers" element={<PermissionRoute permissions={[PERMISSIONS.PROMOTION_VIEW]}><VouchersPage /></PermissionRoute>} />
        <Route path="/notifications" element={<PermissionRoute permissions={[PERMISSIONS.NOTIFICATION_VIEW]}><NotificationsPage /></PermissionRoute>} />
        <Route path="/banners" element={<PermissionRoute permissions={[PERMISSIONS.NOTIFICATION_VIEW]}><BannersPage /></PermissionRoute>} />
        <Route path="/home-content" element={<PermissionRoute permissions={[PERMISSIONS.NOTIFICATION_VIEW]}><HomeContentPage /></PermissionRoute>} />
        <Route path="/complaints" element={<PermissionRoute permissions={[PERMISSIONS.COMPLAINT_VIEW]}><ComplaintsPage /></PermissionRoute>} />
        <Route path="/complaints/:id" element={<PermissionRoute permissions={[PERMISSIONS.COMPLAINT_VIEW]}><ComplaintDetailPage /></PermissionRoute>} />
        <Route path="/roles" element={<PermissionRoute permissions={[PERMISSIONS.ROLE_VIEW]}><RolesPage /></PermissionRoute>} />
      </Route>
      <Route path="*" element={<Navigate to={firstAllowedPath(user)} replace />} />
    </Routes>
  );
}

function firstAllowedPath(user: ReturnType<typeof useAdminAuth>["user"]) {
  const routes = [
    { path: "/dashboard", permissions: [PERMISSIONS.DASHBOARD_VIEW] },
    { path: "/users", permissions: [PERMISSIONS.USER_VIEW] },
    { path: "/orders", permissions: [PERMISSIONS.ORDER_VIEW] },
    { path: "/shops", permissions: [PERMISSIONS.SHOP_VIEW] },
    { path: "/reviews", permissions: [PERMISSIONS.REVIEW_VIEW] },
    { path: "/categories", permissions: [PERMISSIONS.PRODUCT_VIEW] },
    { path: "/shop-promotions", permissions: [PERMISSIONS.PROMOTION_VIEW] },
    { path: "/sitewide-discounts", permissions: [PERMISSIONS.PROMOTION_VIEW] },
    { path: "/collections", permissions: [PERMISSIONS.PROMOTION_VIEW] },
    { path: "/notifications", permissions: [PERMISSIONS.NOTIFICATION_VIEW] },
    { path: "/home-content", permissions: [PERMISSIONS.NOTIFICATION_VIEW] },
    { path: "/complaints", permissions: [PERMISSIONS.COMPLAINT_VIEW] },
    { path: "/roles", permissions: [PERMISSIONS.ROLE_VIEW] },
  ];

  return routes.find((route) => hasAnyPermission(user, route.permissions))?.path ?? "/dashboard";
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
