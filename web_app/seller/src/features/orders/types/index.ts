export interface ApiResponse<T> {
  code?: number;
  message?: string;
  result?: T;
}

export interface PageResponse<T> {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalElements: number;
  data: T[];
}

export type OrderStatus =
  | "PENDING"
  | "CREATED"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPING"
  | "COMPLETED"
  | "CANCELLED"
  | "REFUNDED"
  | "REJECTED";

export interface OrderItemSummary {
  productId: string;
  productName?: string | null;
  productImage?: string | null;
  shopName?: string | null;
  shopId?: string | null;
  variantInfo?: string | null;
  quantity: number;
  finalPrice?: number | null;
}

export interface SellerOrderSummary {
  orderId: string;
  status: OrderStatus;
  createdAt?: string;
  completedAt?: string | null;
  refundedAt?: string | null;
  refundCompleted?: boolean;
  customerName?: string | null;
  customerPhone?: string | null;
  items: OrderItemSummary[];
  totalAmount?: number | null;
  totalPrice?: number | null;
}

export interface ReceiverInfo {
  receiverName?: string | null;
  phone?: string | null;
  detail?: string | null;
  ward?: string | null;
  district?: string | null;
  city?: string | null;
}

export interface OrderItemDetail {
  orderItemId?: string;
  productId: string;
  productName?: string | null;
  productImage?: string | null;
  shopId?: string | null;
  shopName?: string | null;
  skuCode?: string | null;
  variantInfo?: string | null;
  unitPrice?: number | null;
  quantity: number;
  subtotal?: number | null;
  discountAmount?: number | null;
  finalPrice?: number | null;
}

export interface SellerOrderDetail {
  orderId: string;
  receiverInfoResponse?: ReceiverInfo | null;
  status: OrderStatus;
  userId?: string;
  createdAt?: string;
  completedAt?: string | null;
  refundedAt?: string | null;
  refundCompleted?: boolean;
  items: OrderItemDetail[];
  totalAmount?: number | null;
  totalPrice?: number | null;
}

export interface UpdateOrderStatusRequest {
  status: OrderStatus;
}

export type ReturnRequestStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "RETURNING"
  | "REFUNDED"
  | "COMPLETED"
  | "AUTO_REJECTED";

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
  status: ReturnRequestStatus;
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

export interface ReturnRequestReviewRequest {
  status: "APPROVED" | "REJECTED";
  note?: string | null;
}
