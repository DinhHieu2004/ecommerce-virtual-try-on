export const CONFIG = {
  API_GATEWAY: "http://localhost:8888/api/v1",
  CHAT_WS_URL: "ws://localhost:8085/chat/ws",
};

export const API = {
  AUTH: {
    LOGIN: "/identity/auth/token",
    REGISTER: "/identity/users/registration",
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
    ADD_ADDRESS: "/profile/users/addAddress",
    FOLLOW: (userId: string) => `/profile/follow/${userId}`,
    IS_FOLLOWING: (userId: string) => `/profile/follow/is-following/${userId}`,
  },
  FILE: {
    UPLOAD: "/file/media/upload",
  },
  CART: {
    BASE: "/cart",
    ITEMS: "/cart/items",
  },
  PRODUCT: {
    BASE: "/product/products",
    BY_SHOP: (shopId: string) => `/product/products/shop/${shopId}`,
  },
  SEARCH: {
    BASE: "/search",
    PRODUCTS: "/search/products",
    SHOPS: "/search/shops",
    FOLLOWED_PRODUCTS: "/search/followed-products",
  },
  VENDOR: {
    SHOP_DETAIL: (shopId: string) => `/vendor/shops/${shopId}`,
    FEATURED_SHOPS: "/vendor/shops/featured",
  },
  CHAT: {
    CONVERSATIONS: "/chat/conversations",
    MESSAGES: "/chat/messages",
    AI_MESSAGE: "/chat/ai/message",
  },
  ORDER: {
    CREATE: "/order/orders",
    PREVIEW: "/order/orders/preview",
    MY_SUMMARY: "/order/orders/my-order",
    MY_SUMMARY_BY_STATUS: "/order/orders/my-order/status",
    DETAIL: "/order/orders/my-order/detail",
    RETURN_REQUESTS: "/order/orders/returns",
    COMPLAINTS: "/order/orders/complaints",
  },
  PAYMENT: {
    BASE: "/payment",
  },
  REVIEW: {
    BASE: "/product/reviews",
    BY_PRODUCT: (productId: string) => `/product/reviews/products/${productId}`,
    BY_ORDER_ITEM: (orderItemId: string) => `/product/reviews/order-items/${orderItemId}`,
  },
  NOTIFICATION: {
    ACTIVE: "/notification/notifications/active",
  },
  BANNER: {
    ACTIVE: "/notification/banners/active",
  },
  HOME_CONTENT: {
    ACTIVE: "/notification/home-content/active",
  },
  MARKETING: {
    HOME_COLLECTIONS: "/marketing/collections/home-featured",
    COLLECTION_DETAIL: (collectionId: string) => `/marketing/collections/${collectionId}`,
    SHOP_COLLECTIONS: (shopId: string) => `/marketing/shops/${shopId}/collections`,
    ACTIVE_SITE_WIDE_DISCOUNT: "/marketing/discounts/active",
  },
};
