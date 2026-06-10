import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type { ApiResponse } from "../auth/api";

export interface ReviewResponse {
  id: string;
  orderItemId: string;
  productId: string;
  shopId: string;
  userId: string;
  commenterName?: string | null;
  rating: number;
  comment?: string | null;
  hidden: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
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

export const reviewApi = {
  getReviews: async (): Promise<ReviewResponse[]> => {
    const response = await httpClient.get<ApiResponse<ReviewResponse[]>>(API.REVIEW.ADMIN_BASE, {
      headers: getAuthHeaders(),
    });

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai danh sach review.");
    }

    return response.data.result;
  },

  hideReview: async (reviewId: string, hidden = true): Promise<ReviewResponse> => {
    const response = await httpClient.patch<ApiResponse<ReviewResponse>>(
      `${API.REVIEW.ADMIN_HIDE(reviewId)}?hidden=${hidden}`,
      {},
      { headers: getAuthHeaders() },
    );

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the cap nhat review.");
    }

    return response.data.result;
  },

  deleteReview: async (reviewId: string): Promise<void> => {
    const response = await httpClient.delete<ApiResponse<void>>(API.REVIEW.ADMIN_DELETE(reviewId), {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Khong the xoa review.");
    }
  },
};
