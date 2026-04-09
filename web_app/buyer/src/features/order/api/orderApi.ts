import httpClient from "../../../configurations/httpClient";
import { API } from "../../../configurations/configuration";
import type {
  AddressResponse,
  ApiResponse,
  CreateOrderRequest,
  OrderResponse,
  OrderSummaryResponse,
} from "../types";

export const orderApi = {
  getMyAddresses: async (): Promise<AddressResponse[]> => {
    const response = await httpClient.get<ApiResponse<AddressResponse[]>>(
      API.PROFILE.MY_ADDRESS
    );

    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Failed to load addresses");
    }

    return response.data.result || [];
  },

  getMySummaryOrder: async (): Promise<OrderSummaryResponse[]> => {
    const response = await httpClient.get<ApiResponse<OrderSummaryResponse[]>>(
      API.ORDER.MY_SUMMARY
    );

    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Failed to load orders");
    }

    return response.data.result || [];
  },

  getMySummaryOrderByStatus: async (status: string): Promise<OrderSummaryResponse[]> => {
    const response = await httpClient.get<ApiResponse<OrderSummaryResponse[]>>(
      `${API.ORDER.MY_SUMMARY_BY_STATUS}/${status}`
    );

    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Failed to load orders by status");
    }

    return response.data.result || [];
  },

  getDetailOrder: async (orderId: string): Promise<OrderResponse> => {
    const response = await httpClient.get<ApiResponse<OrderResponse>>(
      `${API.ORDER.DETAIL}/${orderId}`
    );

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Failed to load order detail");
    }

    return response.data.result;
  },

  createOrder: async (request: CreateOrderRequest): Promise<OrderResponse[]> => {
    const response = await httpClient.post<ApiResponse<OrderResponse[]>>(
      API.ORDER.CREATE,
      request
    );

    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Failed to create order");
    }

    return response.data.result || [];
  },
};
