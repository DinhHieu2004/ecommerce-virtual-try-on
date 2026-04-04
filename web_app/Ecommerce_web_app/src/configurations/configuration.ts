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
    PASSWORD_RESET_CONFIRM: "/auth/identity/password-reset/confirm",
    HAS_PERMISSION: "/auth/has-permission",
  },
  PROFILE: {
    MY_INFO: "/profile/users/my-profile",
    USER_PROFILE: "/profile/users",
    MY_ADDRESS: "/profile/users/myAddress",
  },
  CART: {
    BASE: "/cart",
    ITEMS: "/cart/items",
  },
  PRODUCT: {
    BASE: "/product/products",
  },
  ORDER: {
    CREATE: "/order/orders",
    PREVIEW: "/order/orders/preview",
    MY_SUMMARY: "/order/orders/my-order",
    MY_SUMMARY_BY_STATUS: "/order/orders/my-order/status",
    DETAIL: "/order/orders/my-order/detail",
  },
};
