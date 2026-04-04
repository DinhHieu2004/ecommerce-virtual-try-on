export interface CartItemAddRequest {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface CartItemUpdateRequest {
  productId: string;
  variantId: string;
  newQuantity: number;
}

export interface CartItemRemoveRequest {
  productId: string;
  variantId: string;
}

// Raw API Response Types
export interface CartItemRaw {
  cartItemId: string;
  productId: string;
  variantId: string;
  quantity: number;
  createdAt: string;
  updatedAt: string;
}

// Raw Cart Response from API
export interface CartResponseRaw {
  cartId: string;
  userId: string;
  status: string;
  items: CartItemRaw[];
}

// Enriched Cart Item with Product Details
export interface CartItemResponse extends CartItemRaw {
  productName: string;
  imageUrl: string;
  price: number;
  totalPrice: number;
  selected?: boolean;
}

// Enriched Cart Response
export interface CartStatus {
  ACTIVE: 'ACTIVE';
  INACTIVE: 'INACTIVE';
  COMPLETED: 'COMPLETED';
  CANCELLED: 'CANCELLED';
}

export const CartStatusResponse = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;

export type CartStatusType = typeof CartStatusResponse[keyof typeof CartStatusResponse];

export interface CartResponse {
  cartId: string;
  userId: string;
  status: CartStatusType;
  items: CartItemResponse[];
  totalItems: number;
  totalPrice: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T> {
  code: number;
  message?: string;
  result?: T;
}
