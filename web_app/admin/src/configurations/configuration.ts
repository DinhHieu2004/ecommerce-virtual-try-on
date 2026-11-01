export const CONFIG = {
  API_GATEWAY: "http://localhost:8888/api/v1",
};

export const API = {
  AUTH: {
    LOGIN: "/identity/auth/token",
    REFRESH: "/identity/auth/refresh",
    LOGOUT: "/identity/auth/logout",
    MY_INFO: "/identity/users/my-info",
  },
  USER: {
    ADMIN_BASE: "/identity/admin/users",
    ADMIN_DETAIL: (userId: string) => `/identity/admin/users/${userId}`,
    ADMIN_STATUS: (userId: string) => `/identity/admin/users/${userId}/status`,
    ADMIN_ROLES: (userId: string) => `/identity/admin/users/${userId}/roles`,
  },
  ROLE: {
    BASE: "/identity/roles",
  },
  PERMISSION: {
    BASE: "/identity/permissions",
  },
  COMPLAINT: {
    BASE: "/order/orders/complaints",
    ADMIN: "/order/orders/complaints/admin",
    ADMIN_DETAIL: (complaintId: string) => `/order/orders/complaints/admin/${complaintId}`,
    ADMIN_RESPOND: (complaintId: string) => `/order/orders/complaints/${complaintId}/admin/respond`,
  },
  ORDER: {
    ADMIN_BASE: "/order/admin/orders",
    ADMIN_DETAIL: (orderId: string) => `/order/admin/orders/${orderId}`,
    ADMIN_STATUS: (orderId: string) => `/order/admin/orders/${orderId}/status`,
  },
  SHOP: {
    ADMIN_BASE: "/vendor/admin/shops",
    ADMIN_STATUS: (shopId: string) => `/vendor/admin/shops/${shopId}/status`,
  },
  REVIEW: {
    ADMIN_BASE: "/product/admin/reviews",
    ADMIN_HIDE: (reviewId: string) => `/product/admin/reviews/${reviewId}/hide`,
    ADMIN_DETAIL: (reviewId: string) => `/product/reviews/${reviewId}`,
    ADMIN_DELETE: (reviewId: string) => `/product/admin/reviews/${reviewId}`,
  },
  CATEGORY: {
    ADMIN_BASE: "/product/admin/categories",
    ADMIN_DETAIL: (categoryId: string) => `/product/admin/categories/${categoryId}`,
  },
  PRODUCT: {
    BASE: "/product/products",
    DETAIL: (productId: string) => `/product/products/${productId}`,
  },
  PROMOTION: {
    BASE: "/marketing/promotions",
    DETAIL: (promotionId: string) => `/marketing/promotions/${promotionId}`,
    ACTIVATE: (promotionId: string) => `/marketing/promotions/${promotionId}/activate`,
    DEACTIVATE: (promotionId: string) => `/marketing/promotions/${promotionId}/deactivate`,
  },
  DISCOUNT: {
    BASE: "/marketing/admin/discounts",
    DETAIL: (discountId: string) => `/marketing/admin/discounts/${discountId}`,
    ACTIVATE: (discountId: string) => `/marketing/admin/discounts/${discountId}/activate`,
    DEACTIVATE: (discountId: string) => `/marketing/admin/discounts/${discountId}/deactivate`,
  },
  VOUCHER: {
    BASE: "/marketing/admin/vouchers",
    DETAIL: (voucherId: string) => `/marketing/admin/vouchers/${voucherId}`,
    ACTIVATE: (voucherId: string) => `/marketing/admin/vouchers/${voucherId}/activate`,
    DEACTIVATE: (voucherId: string) => `/marketing/admin/vouchers/${voucherId}/deactivate`,
  },
  NOTIFICATION: {
    ADMIN_BASE: "/notification/admin/notifications",
    ADMIN_DETAIL: (messageId: string) => `/notification/admin/notifications/${messageId}`,
    ADMIN_ACTIVATE: (messageId: string) => `/notification/admin/notifications/${messageId}/activate`,
    ADMIN_DEACTIVATE: (messageId: string) => `/notification/admin/notifications/${messageId}/deactivate`,
    ACTIVE: "/notification/notifications/active",
  },
  BANNER: {
    ADMIN_BASE: "/notification/admin/banners",
    ADMIN_DETAIL: (bannerId: string) => `/notification/admin/banners/${bannerId}`,
    ADMIN_ACTIVATE: (bannerId: string) => `/notification/admin/banners/${bannerId}/activate`,
    ADMIN_DEACTIVATE: (bannerId: string) => `/notification/admin/banners/${bannerId}/deactivate`,
    UPLOAD: "/notification/admin/banners/upload",
    ACTIVE: "/notification/banners/active",
  },
  HOME_CONTENT: {
    ADMIN_BASE: "/notification/admin/home-content",
    ADMIN_DETAIL: (contentId: string) => `/notification/admin/home-content/${contentId}`,
    ADMIN_ACTIVATE: (contentId: string) => `/notification/admin/home-content/${contentId}/activate`,
    ADMIN_DEACTIVATE: (contentId: string) => `/notification/admin/home-content/${contentId}/deactivate`,
    ACTIVE: "/notification/home-content/active",
  },
  COLLECTION: {
    ADMIN_BASE: "/marketing/admin/collections",
    ADMIN_UPLOAD_IMAGE: "/marketing/admin/collections/upload-image",
    ADMIN_DETAIL: (collectionId: string) => `/marketing/admin/collections/${collectionId}`,
    ADMIN_ACTIVATE: (collectionId: string) => `/marketing/admin/collections/${collectionId}/activate`,
    ADMIN_DEACTIVATE: (collectionId: string) => `/marketing/admin/collections/${collectionId}/deactivate`,
    ADMIN_PRODUCTS: (collectionId: string) => `/marketing/admin/collections/${collectionId}/products`,
    ADMIN_PRODUCT_DETAIL: (collectionId: string, productId: string) =>
      `/marketing/admin/collections/${collectionId}/products/${productId}`,
  },
  DASHBOARD: {
    ADMIN: "/order/admin/dashboard",
    ADMIN_ANALYTICS: "/order/admin/dashboard/analytics",
  },
  CHAT: {
    AI_MESSAGE: "/chat/ai/message",
  },
};
