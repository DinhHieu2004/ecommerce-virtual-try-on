export const CONFIG = {
  API_GATEWAY: "http://localhost:8888/api/v1",
  CHAT_WS_URL: "ws://localhost:8085/chat/ws",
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
    UPDATE_SHOP: "/vendor/my-shop",
    UPDATE_AVATAR: "/vendor/my-shop/avatar",
    DELETE_SHOP: "/vendor/my-shop",
    SHOP_DETAIL: "/vendor/shops",
    SHOP_STATS: "/vendor/shops/stats",
  },
  PRODUCT: {
    BASE: "/product/products",
    CREATE: "/product/products",
    BRANDS: "/product/brands",
    CATEGORIES: "/product/categories",
    DETAIL: (productId: string) => `/product/products/${productId}`,
    BY_SHOP: (shopId: string) => `/product/products/shop/${shopId}`,
    SHIPPING_PROVIDERS: "/product/shipping-providers",
    UPDATE: (productId: string) => `/product/products/${productId}`,
  },
  CHAT: {
    CONVERSATIONS: "/chat/conversations",
    MESSAGES: "/chat/messages",
    AI_MESSAGE: "/chat/ai/message",
  },
  ORDER: {
    BASE: "/order/orders/seller",
    DETAIL: (orderId: string) => `/order/orders/seller/detail/${orderId}`,
    BY_STATUS: (status: string) => `/order/orders/seller/status/${status}`,
    ANALYTICS: "/order/orders/seller/analytics",
    UPDATE_STATUS: (orderId: string) => `/order/orders/seller/${orderId}/status`,
    DELETE: (orderId: string) => `/order/orders/seller/${orderId}`,
    RETURNS: "/order/orders/returns",
  },
  MARKETING: {
    PROMOTIONS: "/marketing/promotions",
    COLLECTIONS: "/marketing/my-shop/collections",
    COLLECTION_UPLOAD_IMAGE: "/marketing/my-shop/collections/upload-image",
    COLLECTION_DETAIL: (collectionId: string) => `/marketing/my-shop/collections/${collectionId}`,
    COLLECTION_PRODUCTS: (collectionId: string) => `/marketing/my-shop/collections/${collectionId}/products`,
    COLLECTION_PRODUCT_DETAIL: (collectionId: string, productId: string) =>
      `/marketing/my-shop/collections/${collectionId}/products/${productId}`,
    CAMPAIGNS: "/vendor/campaigns",
  },
};
