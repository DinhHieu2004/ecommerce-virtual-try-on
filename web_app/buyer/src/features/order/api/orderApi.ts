import httpClient from "../../../configurations/httpClient";
import { API } from "../../../configurations/configuration";
import type {
  AddressResponse,
  AddressRequest,
  ComplaintCreateRequest,
  ComplaintResponse,
  ApiResponse,
  CreateOrderRequest,
  OrderResponse,
  OrderSummaryResponse,
  ReturnRequestCreateRequest,
  ReturnRequestResponse,
} from "../types";

type FileUploadResponse = {
  originalFileName: string;
  url: string;
};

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

  createAddress: async (request: AddressRequest): Promise<AddressResponse> => {
    const response = await httpClient.post<ApiResponse<AddressResponse>>(
      API.PROFILE.ADD_ADDRESS,
      request
    );

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Failed to create address");
    }

    return response.data.result;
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

  confirmDelivered: async (orderId: string): Promise<OrderResponse> => {
    const response = await httpClient.patch<ApiResponse<OrderResponse>>(
      `${API.ORDER.MY_SUMMARY}/${orderId}/confirm-delivered`,
    );

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Failed to confirm delivery");
    }

    return response.data.result;
  },

  createOrder: async (request: CreateOrderRequest): Promise<OrderResponse[]> => {
    const response = await httpClient.post<ApiResponse<OrderResponse[]>>(
      `${API.ORDER.CREATE}/checkout`,
      request
    );

    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Failed to create order");
    }

    return response.data.result || [];
  },

  uploadFiles: async (files: File[]): Promise<string[]> => {
    const uploaded: string[] = [];

    for (const file of files) {
      const formData = new FormData();
      formData.append("file", file);

      const response = await httpClient.post<ApiResponse<FileUploadResponse>>(API.FILE.UPLOAD, formData, {
      });

      if (response.data.code !== 1000 || !response.data.result?.url) {
        throw new Error(response.data.message || "Failed to upload evidence image");
      }

      uploaded.push(response.data.result.url);
    }

    return uploaded;
  },

  createReturnRequest: async (request: ReturnRequestCreateRequest): Promise<ReturnRequestResponse> => {
    const response = await httpClient.post<ApiResponse<ReturnRequestResponse>>(
      API.ORDER.RETURN_REQUESTS,
      request,
    );

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Failed to create return request");
    }

    return response.data.result;
  },

  getMyReturnRequests: async (): Promise<ReturnRequestResponse[]> => {
    const response = await httpClient.get<ApiResponse<ReturnRequestResponse[]>>(
      `${API.ORDER.RETURN_REQUESTS}/my`,
    );

    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Failed to load return requests");
    }

    return response.data.result || [];
  },

  createComplaint: async (request: ComplaintCreateRequest): Promise<ComplaintResponse> => {
    const response = await httpClient.post<ApiResponse<ComplaintResponse>>(
      API.ORDER.COMPLAINTS,
      request,
    );

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Failed to create complaint");
    }

    return response.data.result;
  },

  getMyComplaints: async (): Promise<ComplaintResponse[]> => {
    const response = await httpClient.get<ApiResponse<ComplaintResponse[]>>(
      `${API.ORDER.COMPLAINTS}/my`,
    );

    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Failed to load complaints");
    }

    return response.data.result || [];
  },
};
