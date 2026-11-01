import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type { ApiResponse } from "../auth/api";

export interface SiteWideDiscountResponse {
  discountId: string;
  code: string;
  name: string;
  description?: string | null;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  stackableWithShopPromotions: boolean;
  startTime: string;
  endTime: string;
  status: "DRAFT" | "SCHEDULED" | "ACTIVE" | "DISABLED" | "EXPIRED";
  createdAt: string;
  updatedAt: string;
}

export interface SiteWideDiscountUpsertRequest {
  code: string;
  name: string;
  description?: string;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  stackableWithShopPromotions: boolean;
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

export const discountApi = {
  list: async (): Promise<SiteWideDiscountResponse[]> => {
    const response = await httpClient.get<ApiResponse<SiteWideDiscountResponse[]>>(API.DISCOUNT.BASE, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Không thể tải danh sách giảm giá.");
    }
    return response.data.result;
  },

  detail: async (discountId: string): Promise<SiteWideDiscountResponse> => {
    const response = await httpClient.get<ApiResponse<SiteWideDiscountResponse>>(API.DISCOUNT.DETAIL(discountId), {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Không thể tải chi tiết giảm giá.");
    }
    return response.data.result;
  },

  create: async (request: SiteWideDiscountUpsertRequest): Promise<SiteWideDiscountResponse> => {
    const response = await httpClient.post<ApiResponse<SiteWideDiscountResponse>>(API.DISCOUNT.BASE, request, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Không thể tạo giảm giá.");
    }
    return response.data.result;
  },

  update: async (discountId: string, request: SiteWideDiscountUpsertRequest): Promise<SiteWideDiscountResponse> => {
    const response = await httpClient.put<ApiResponse<SiteWideDiscountResponse>>(API.DISCOUNT.DETAIL(discountId), request, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Không thể cập nhật giảm giá.");
    }
    return response.data.result;
  },

  activate: async (discountId: string): Promise<SiteWideDiscountResponse> => {
    const response = await httpClient.post<ApiResponse<SiteWideDiscountResponse>>(
      API.DISCOUNT.ACTIVATE(discountId),
      {},
      { headers: getAuthHeaders() },
    );
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Không thể kích hoạt giảm giá.");
    }
    return response.data.result;
  },

  deactivate: async (discountId: string): Promise<SiteWideDiscountResponse> => {
    const response = await httpClient.post<ApiResponse<SiteWideDiscountResponse>>(
      API.DISCOUNT.DEACTIVATE(discountId),
      {},
      { headers: getAuthHeaders() },
    );
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Không thể tạm dừng giảm giá.");
    }
    return response.data.result;
  },

  delete: async (discountId: string): Promise<void> => {
    const response = await httpClient.delete<ApiResponse<void>>(API.DISCOUNT.DETAIL(discountId), {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Không thể xóa giảm giá.");
    }
  },
};
