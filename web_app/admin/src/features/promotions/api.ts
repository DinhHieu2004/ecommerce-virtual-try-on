import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type { ApiResponse } from "../auth/api";

export interface PromotionItemResponse {
  promotionItemId: string;
  productId: string;
  variantId: string;
  originalPrice: number;
  promotionalPrice: number;
  stockLimit: number;
  soldQuantity: number;
  availableStock: number;
}

export interface PromotionResponse {
  promotionId: string;
  name: string;
  description?: string | null;
  type: "NORMAL" | "FLASH_SALE";
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  startTime: string;
  endTime: string;
  status: "DRAFT" | "SCHEDULED" | "ACTIVE" | "DISABLED";
  perUserLimit?: number | null;
  flashSalePreloaded?: boolean | null;
  items: PromotionItemResponse[];
}

export interface VoucherResponse {
  voucherId: string;
  code: string;
  name: string;
  description?: string | null;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  minOrderValue?: number | null;
  maxDiscountAmount?: number | null;
  usageLimit?: number | null;
  usedCount?: number | null;
  remainingUsage?: number | null;
  perUserLimit?: number | null;
  startTime: string;
  endTime: string;
  status: "DRAFT" | "SCHEDULED" | "ACTIVE" | "DISABLED" | "EXPIRED";
  createdAt: string;
  updatedAt: string;
}

export interface PromotionItemRequest {
  productId: string;
  variantId: string;
  originalPrice: number;
  stockLimit?: number;
}

export interface PromotionUpsertRequest {
  type: "NORMAL" | "FLASH_SALE";
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  startTime: string;
  endTime: string;
  name: string;
  description?: string;
  perUserLimit?: number;
  items: PromotionItemRequest[];
}

export interface VoucherUpsertRequest {
  code: string;
  name: string;
  description?: string;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  minOrderValue?: number | null;
  maxDiscountAmount?: number | null;
  usageLimit?: number | null;
  perUserLimit?: number | null;
  startTime: string;
  endTime: string;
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

export const promotionApi = {
  list: async (params?: { type?: string; status?: string }): Promise<PromotionResponse[]> => {
    const searchParams = new URLSearchParams();
    if (params?.type) searchParams.set("type", params.type);
    if (params?.status) searchParams.set("status", params.status);
    const query = searchParams.toString();
    const url = query ? `${API.PROMOTION.BASE}?${query}` : API.PROMOTION.BASE;
    const response = await httpClient.get<ApiResponse<PromotionResponse[]>>(url, { headers: getAuthHeaders() });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai danh sach promotion.");
    }
    return response.data.result;
  },

  detail: async (promotionId: string): Promise<PromotionResponse> => {
    const response = await httpClient.get<ApiResponse<PromotionResponse>>(API.PROMOTION.DETAIL(promotionId), {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai chi tiet promotion.");
    }
    return response.data.result;
  },

  create: async (request: PromotionUpsertRequest): Promise<PromotionResponse> => {
    const response = await httpClient.post<ApiResponse<PromotionResponse>>(API.PROMOTION.BASE, request, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tao promotion.");
    }
    return response.data.result;
  },

  update: async (promotionId: string, request: PromotionUpsertRequest): Promise<PromotionResponse> => {
    const response = await httpClient.put<ApiResponse<PromotionResponse>>(API.PROMOTION.DETAIL(promotionId), request, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the cap nhat promotion.");
    }
    return response.data.result;
  },

  activate: async (promotionId: string): Promise<PromotionResponse> => {
    const response = await httpClient.post<ApiResponse<PromotionResponse>>(API.PROMOTION.ACTIVATE(promotionId), {}, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the kich hoat promotion.");
    }
    return response.data.result;
  },

  deactivate: async (promotionId: string): Promise<PromotionResponse> => {
    const response = await httpClient.post<ApiResponse<PromotionResponse>>(API.PROMOTION.DEACTIVATE(promotionId), {}, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the vo hieu hoa promotion.");
    }
    return response.data.result;
  },

  delete: async (promotionId: string): Promise<void> => {
    const response = await httpClient.delete<ApiResponse<void>>(API.PROMOTION.DETAIL(promotionId), {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Khong the xoa promotion.");
    }
  },
};

export const voucherApi = {
  list: async (): Promise<VoucherResponse[]> => {
    const response = await httpClient.get<ApiResponse<VoucherResponse[]>>(API.VOUCHER.BASE, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai danh sach voucher.");
    }
    return response.data.result;
  },

  detail: async (voucherId: string): Promise<VoucherResponse> => {
    const response = await httpClient.get<ApiResponse<VoucherResponse>>(API.VOUCHER.DETAIL(voucherId), {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai chi tiet voucher.");
    }
    return response.data.result;
  },

  create: async (request: VoucherUpsertRequest): Promise<VoucherResponse> => {
    const response = await httpClient.post<ApiResponse<VoucherResponse>>(API.VOUCHER.BASE, request, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tao voucher.");
    }
    return response.data.result;
  },

  update: async (voucherId: string, request: VoucherUpsertRequest): Promise<VoucherResponse> => {
    const response = await httpClient.put<ApiResponse<VoucherResponse>>(API.VOUCHER.DETAIL(voucherId), request, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the cap nhat voucher.");
    }
    return response.data.result;
  },

  activate: async (voucherId: string): Promise<VoucherResponse> => {
    const response = await httpClient.post<ApiResponse<VoucherResponse>>(API.VOUCHER.ACTIVATE(voucherId), {}, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the kich hoat voucher.");
    }
    return response.data.result;
  },

  deactivate: async (voucherId: string): Promise<VoucherResponse> => {
    const response = await httpClient.post<ApiResponse<VoucherResponse>>(API.VOUCHER.DEACTIVATE(voucherId), {}, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the vo hieu hoa voucher.");
    }
    return response.data.result;
  },

  delete: async (voucherId: string): Promise<void> => {
    const response = await httpClient.delete<ApiResponse<void>>(API.VOUCHER.DETAIL(voucherId), {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Khong the xoa voucher.");
    }
  },
};
