import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type { ApiResponse } from "../auth/api";

export interface AdminCategoryResponse {
  categoryId: string;
  categoryName: string;
  urlImage?: string | null;
  categoryPath?: string | null;
  tryOnType?: string | null;
  level?: number | null;
  parentId?: string | null;
  children: AdminCategoryResponse[];
}

export interface AdminCategoryRequest {
  categoryName: string;
  parentId?: string | null;
  urlImage?: string | null;
  tryOnType?: string | null;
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

export const categoryApi = {
  list: async (): Promise<AdminCategoryResponse[]> => {
    const response = await httpClient.get<ApiResponse<AdminCategoryResponse[]>>(API.CATEGORY.ADMIN_BASE, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai danh sach category.");
    }
    return response.data.result;
  },

  detail: async (categoryId: string): Promise<AdminCategoryResponse> => {
    const response = await httpClient.get<ApiResponse<AdminCategoryResponse>>(API.CATEGORY.ADMIN_DETAIL(categoryId), {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai chi tiet category.");
    }
    return response.data.result;
  },

  create: async (request: AdminCategoryRequest): Promise<AdminCategoryResponse> => {
    const response = await httpClient.post<ApiResponse<AdminCategoryResponse>>(API.CATEGORY.ADMIN_BASE, request, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tao category.");
    }
    return response.data.result;
  },

  update: async (categoryId: string, request: AdminCategoryRequest): Promise<AdminCategoryResponse> => {
    const response = await httpClient.put<ApiResponse<AdminCategoryResponse>>(API.CATEGORY.ADMIN_DETAIL(categoryId), request, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the cap nhat category.");
    }
    return response.data.result;
  },

  delete: async (categoryId: string): Promise<void> => {
    const response = await httpClient.delete<ApiResponse<void>>(API.CATEGORY.ADMIN_DETAIL(categoryId), {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Khong the xoa category.");
    }
  },
};
