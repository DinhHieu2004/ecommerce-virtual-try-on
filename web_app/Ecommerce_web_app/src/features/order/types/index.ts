export interface OrderDraftItem {
  productId: string;
  variantId: string;
  quantity: number;
  productName: string;
  imageUrl: string;
  price: number;
  skuCode: string;
  shopId: string;
}

export interface OrderDraft {
  source: "product" | "cart";
  items: OrderDraftItem[];
}

export interface AddressResponse {
  id: string;
  userId: string;
  receiverName: string;
  phone: string;
  detail: string;
  ward: string;
  district: string;
  city: string;
  isDefault: boolean;
}

export interface ReceiverInfoRequest {
  receiverName: string;
  phone: string;
  detail: string;
  ward: string;
  district: string;
  city: string;
}

export interface OrderItemRequest {
  productId: string;
  variantId: string;
  quantity: number;
  shopId: string;
  productName: string;
  productImage: string;
  skuCode: string;
}

export interface CreateOrderRequest {
  items: OrderItemRequest[];
  receiverInfo: ReceiverInfoRequest;
}

export interface OrderItemResponse {
  orderItemId: string;
  productId: string;
  productName: string;
  productImage: string;
  shopId: string;
  skuCode: string;
  variantInfo: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  discountAmount: number;
  finalPrice: number;
}

export interface ReceiverInfoResponse {
  receiverName: string;
  phone: string;
  detail: string;
  ward: string;
  district: string;
  city: string;
}

export interface OrderResponse {
  orderId: string;
  receiverInfoResponse: ReceiverInfoResponse;
  status: string;
  userId: string;
  createdAt: string;
  items: OrderItemResponse[];
  totalAmount: number;
  totalPrice: number;
}

export interface OrderItemSummaryResponse {
  productId: string;
  productName: string;
  productImage: string;
  shopName: string;
  shopId: string;
  variantInfo: string;
  quantity: number;
  finalPrice: number;
}

export interface OrderSummaryResponse {
  orderId: string;
  status: string;
  createdAt: string;
  items: OrderItemSummaryResponse[];
  totalAmount: number;
  totalPrice: number;
}

export interface ApiResponse<T> {
  code: number;
  message?: string;
  result?: T;
}
