import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";

export interface ApiResponse<T> {
  code: number;
  message?: string;
  result?: T;
}

export interface TopSellingProductResponse {
  productId: string;
  productName: string;
  productImage?: string | null;
  soldQuantity: number;
  revenue: number;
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

export async function getSellerDashboardAnalytics(params: {
  from: string;
  to: string;
}): Promise<DashboardAnalyticsResponse> {
  const search = new URLSearchParams(params).toString();
  const response = await httpClient.get<ApiResponse<DashboardAnalyticsResponse>>(
    `${API.ORDER.ANALYTICS}?${search}`,
  );

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the tai dashboard analytics.");
  }

  return response.data.result;
}
