import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type { ApiResponse } from "../auth/api";

export interface TopSellingProductResponse {
  productId: string;
  productName: string;
  productImage?: string | null;
  soldQuantity: number;
  revenue: number;
}

export interface AdminDashboardResponse {
  totalUsers: number;
  totalOrders: number;
  revenue: number;
  refundCount: number;
  topSellingProducts: TopSellingProductResponse[];
}

export interface DashboardTimeSeriesPoint {
  date: string;
  orders: number;
  revenue: number;
}

export interface DashboardStatusBreakdown {
  status: string;
  count: number;
}

export interface DashboardAnalyticsResponse {
  from: string;
  to: string;
  totalOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  revenue: number;
  averageOrderValue: number;
  revenueSeries: DashboardTimeSeriesPoint[];
  statusBreakdown: DashboardStatusBreakdown[];
  topSellingProducts: TopSellingProductResponse[];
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

export const dashboardApi = {
  getAdminDashboard: async (): Promise<AdminDashboardResponse> => {
    const response = await httpClient.get<ApiResponse<AdminDashboardResponse>>(API.DASHBOARD.ADMIN, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai dashboard.");
    }
    return response.data.result;
  },
  getAdminAnalytics: async (params: { from: string; to: string }): Promise<DashboardAnalyticsResponse> => {
    const search = new URLSearchParams(params).toString();
    const response = await httpClient.get<ApiResponse<DashboardAnalyticsResponse>>(
      `${API.DASHBOARD.ADMIN_ANALYTICS}?${search}`,
      { headers: getAuthHeaders() },
    );
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai analytics.");
    }
    return response.data.result;
  },
};
