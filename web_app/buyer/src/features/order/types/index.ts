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

export type AddressRequest = Omit<AddressResponse, "id" | "userId">;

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
  paymentMethod?: "COD" | "VNPAY";
  returnUrl?: string;
  cancelUrl?: string;
  ipAddress?: string;
  voucherCode?: string;
  idempotencyKey?: string;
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
  paymentId?: string | null;
  paymentUrl?: string | null;
  paymentMethod?: "COD" | "VNPAY" | null;
  paymentStatus?: string | null;
  paymentCompletedAt?: string | null;
  paymentTransactionId?: string | null;
  createdAt: string;
  completedAt?: string | null;
  refundedAt?: string | null;
  refundCompleted?: boolean;
  items: OrderItemResponse[];
  totalAmount: number;
  totalPrice: number;
}

export interface OrderItemSummaryResponse {
  orderItemId: string;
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
  paymentId?: string | null;
  paymentUrl?: string | null;
  paymentMethod?: "COD" | "VNPAY" | null;
  paymentStatus?: string | null;
  paymentCompletedAt?: string | null;
  paymentTransactionId?: string | null;
  createdAt: string;
  completedAt?: string | null;
  refundedAt?: string | null;
  refundCompleted?: boolean;
  items: OrderItemSummaryResponse[];
  totalAmount: number;
  totalPrice: number;
}

export interface ReturnRequestCreateRequest {
  orderId: string;
  orderItemId: string;
  reason: string;
  pickupAddress: string;
  bankAccountNumber: string;
  bankAccountName: string;
  bankName: string;
  evidenceUrls: string[];
}

export interface ReturnRequestResponse {
  returnRequestId: string;
  orderId: string;
  orderItemId: string;
  productId: string;
  shopId: string;
  requesterId: string;
  reason: string;
  pickupAddress: string;
  bankAccountNumber: string;
  bankAccountName: string;
  bankName: string;
  evidenceUrls: string[];
  status: string;
  reviewNote?: string | null;
  refundNote?: string | null;
  refundCompleted: boolean;
  expiryAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  approvedAt?: string | null;
  rejectedAt?: string | null;
  returningAt?: string | null;
  refundedAt?: string | null;
  completedAt?: string | null;
}

export interface ComplaintCreateRequest {
  orderId: string;
  orderItemId?: string | null;
  subject: string;
  reason: string;
  details?: string | null;
  evidenceUrls: string[];
  requestRefund: boolean;
}

export interface ComplaintResponse {
  complaintId: string;
  orderId: string;
  orderItemId?: string | null;
  productId?: string | null;
  shopId?: string | null;
  requesterId: string;
  subject: string;
  reason: string;
  details?: string | null;
  evidenceUrls: string[];
  status: string;
  resolutionNote?: string | null;
  refundRequested: boolean;
  refundCompleted: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
  investigatedAt?: string | null;
  resolvedAt?: string | null;
  rejectedAt?: string | null;
}

export interface ApiResponse<T> {
  code: number;
  message?: string;
  result?: T;
}
