import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type { ApiResponse, UserResponse } from "../auth/api";

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface GetUsersParams {
  search?: string;
  role?: string;
  status?: string;
  page?: number;
  size?: number;
}

export interface UserStatusUpdateRequest {
  status: "ACTIVE" | "BANNED" | "INACTIVE";
}

export interface UserRolesUpdateRequest {
  roles: string[];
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

const buildQueryString = (params: GetUsersParams) => {
  const searchParams = new URLSearchParams();

  if (params.search) searchParams.set("search", params.search);
  if (params.role) searchParams.set("role", params.role);
  if (params.status) searchParams.set("status", params.status);
  if (params.page !== undefined) searchParams.set("page", String(params.page));
  if (params.size !== undefined) searchParams.set("size", String(params.size));

  const query = searchParams.toString();
  return query ? `?${query}` : "";
};

export const userApi = {
  getUsers: async (params: GetUsersParams = {}): Promise<PageResponse<UserResponse>> => {
    const response = await httpClient.get<ApiResponse<PageResponse<UserResponse>>>(
      `${API.USER.ADMIN_BASE}${buildQueryString(params)}`,
      { headers: getAuthHeaders() },
    );

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai danh sach nguoi dung.");
    }

    return response.data.result;
  },

  getUser: async (userId: string): Promise<UserResponse> => {
    const response = await httpClient.get<ApiResponse<UserResponse>>(API.USER.ADMIN_DETAIL(userId), {
      headers: getAuthHeaders(),
    });

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai chi tiet nguoi dung.");
    }

    return response.data.result;
  },

  updateUserStatus: async (userId: string, request: UserStatusUpdateRequest): Promise<UserResponse> => {
    const response = await httpClient.patch<ApiResponse<UserResponse>>(API.USER.ADMIN_STATUS(userId), request, {
      headers: getAuthHeaders(),
    });

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the cap nhat trang thai nguoi dung.");
    }

    return response.data.result;
  },

  updateUserRoles: async (userId: string, request: UserRolesUpdateRequest): Promise<UserResponse> => {
    const response = await httpClient.patch<ApiResponse<UserResponse>>(API.USER.ADMIN_ROLES(userId), request, {
      headers: getAuthHeaders(),
    });

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the cap nhat vai tro nguoi dung.");
    }

    return response.data.result;
  },
};
