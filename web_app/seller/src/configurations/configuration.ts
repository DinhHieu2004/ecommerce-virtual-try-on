export const CONFIG = {
  API_GATEWAY: "http://localhost:8888/api/v1",
};

export const API = {
  AUTH: {
    LOGIN: "/identity/auth/token",
    REGISTER: "/identity/auth/register",
    VERIFY_EMAIL: "/identity/auth/verify",
    REFRESH: "/identity/auth/refresh",
    LOGOUT: "/identity/auth/logout",
    ME: "/identity/auth/me",
    CHANGE_PASSWORD: "/identity/auth/change-password",
    PASSWORD_RESET_REQUEST: "/identity/auth/password-reset/request",
    PASSWORD_RESET_CONFIRM: "/identity/auth/password-reset/confirm",
  },
  VENDOR: {
    MY_SHOP: "/vendor/my-shop",
    CREATE_SHOP: "/vendor/create-shop",
    SHOP_DETAIL: "/vendor/shops",
    SHOP_STATS: "/vendor/shops/stats",
  },
  PRODUCT: {
    BASE: "/product/products",
    DETAIL: (productId: string) => `/product/products/${productId}`,
    BY_SHOP: (shopId: string) => `/product/products/shop/${shopId}`,
  },
  ORDER: {
    BASE: "/vendor/orders",
    DETAIL: "/vendor/orders/detail",
    STATS: "/vendor/orders/stats",
  },
  MARKETING: {
    PROMOTIONS: "/promotion/promotions",
    CAMPAIGNS: "/vendor/campaigns",
  },
};
