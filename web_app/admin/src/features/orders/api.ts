import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type { ApiResponse } from "../auth/api";

export interface OrderItemSummaryResponse {
  orderItemId: string;
  productId?: string | null;
  productName?: string | null;
  productImage?: string | null;
  shopName?: string | null;
  shopId?: string | null;
  variantInfo?: string | null;
  quantity?: number | null;
  finalPrice?: number | null;
}

export interface AdminOrderSummaryResponse {
  orderId: string;
  userId: string;
  status: string;
  createdAt?: string | null;
  completedAt?: string | null;
  refundedAt?: string | null;
  refundCompleted: boolean;
  totalAmount?: number | null;
  totalPrice?: number | null;
}

export interface OrderResponse {
  orderId: string;
  userId: string;
  status: string;
  createdAt?: string | null;
  completedAt?: string | null;
  refundedAt?: string | null;
  refundCompleted: boolean;
  totalAmount?: number | null;
  totalPrice?: number | null;
  items: OrderItemSummaryResponse[];
}

export interface PageResponse<T> {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalElements: number;
  data: T[];
}

export interface AdminOrderStatusUpdateRequest {
  status: string;
  refundCompleted?: boolean;
}

const getAuthHeaders = () => {
  const raw = localStorage.getItem("adminAuthData");
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as { token?: string };
    return parsed.token ? { Authorization: `Bearer ${parsed.token}` } : {};
  } catch {
    return {};
  }
};

export const orderApi = {
  getOrders: async (status?: string, page = 1, size = 10): Promise<PageResponse<AdminOrderSummaryResponse>> => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    params.set("page", String(page));
    params.set("size", String(size));

    const response = await httpClient.get<ApiResponse<PageResponse<AdminOrderSummaryResponse>>>(
      `${API.ORDER.ADMIN_BASE}?${params.toString()}`,
      { headers: getAuthHeaders() },
    );

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai danh sach don hang.");
    }

    return response.data.result;
  },

  getOrder: async (orderId: string): Promise<OrderResponse> => {
    const response = await httpClient.get<ApiResponse<OrderResponse>>(API.ORDER.ADMIN_DETAIL(orderId), {
      headers: getAuthHeaders(),
    });

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai chi tiet don hang.");
    }

    return response.data.result;
  },

  updateStatus: async (orderId: string, request: AdminOrderStatusUpdateRequest): Promise<OrderResponse> => {
    const response = await httpClient.patch<ApiResponse<OrderResponse>>(API.ORDER.ADMIN_STATUS(orderId), request, {
      headers: getAuthHeaders(),
    });

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the cap nhat don hang.");
    }

    return response.data.result;
  },
};
