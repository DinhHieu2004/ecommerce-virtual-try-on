import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type {
  ApiResponse,
  CreateReviewRequest,
  ReviewResponse,
  UpdateReviewRequest,
} from "./types";

export const reviewApi = {
  getProductReviews: async (productId: string): Promise<ReviewResponse[]> => {
    const response = await httpClient.get<ApiResponse<ReviewResponse[]>>(API.REVIEW.BY_PRODUCT(productId));

    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Failed to load reviews");
    }

    return response.data.result || [];
  },

  getMyReviewByOrderItem: async (orderItemId: string): Promise<ReviewResponse | null> => {
    try {
      const response = await httpClient.get<ApiResponse<ReviewResponse>>(API.REVIEW.BY_ORDER_ITEM(orderItemId));

      if (response.data.code !== 1000 || !response.data.result) {
        return null;
      }

      return response.data.result;
    } catch (error) {
      const status = typeof error === "object" && error !== null ? (error as { response?: { status?: number } }).response?.status : undefined;
      if (status === 404) {
        return null;
      }

      throw error;
    }
  },

  createReview: async (request: CreateReviewRequest): Promise<ReviewResponse> => {
    const response = await httpClient.post<ApiResponse<ReviewResponse>>(API.REVIEW.BASE, request);

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Failed to create review");
    }

    return response.data.result;
  },

  updateReview: async (reviewId: string, request: UpdateReviewRequest): Promise<ReviewResponse> => {
    const response = await httpClient.put<ApiResponse<ReviewResponse>>(
      `${API.REVIEW.BASE}/${reviewId}`,
      request
    );

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Failed to update review");
    }

    return response.data.result;
  },
};
