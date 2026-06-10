import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type { ApiResponse, ComplaintResponse, ComplaintStatusUpdateRequest } from "./types";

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

export const complaintApi = {
  getComplaints: async (status?: string): Promise<ComplaintResponse[]> => {
    const url = status ? `${API.COMPLAINT.ADMIN}?status=${encodeURIComponent(status)}` : API.COMPLAINT.ADMIN;
    const response = await httpClient.get<ApiResponse<ComplaintResponse[]>>(url, {
      headers: getAuthHeaders(),
    });

    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Không thể tải danh sách khiếu nại.");
    }

    return response.data.result || [];
  },

  getComplaintDetail: async (complaintId: string): Promise<ComplaintResponse> => {
    const response = await httpClient.get<ApiResponse<ComplaintResponse>>(API.COMPLAINT.ADMIN_DETAIL(complaintId), {
      headers: getAuthHeaders(),
    });

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Không thể tải chi tiết khiếu nại.");
    }

    return response.data.result;
  },

  respondComplaint: async (
    complaintId: string,
    request: ComplaintStatusUpdateRequest,
  ): Promise<ComplaintResponse> => {
    const response = await httpClient.patch<ApiResponse<ComplaintResponse>>(
      API.COMPLAINT.ADMIN_RESPOND(complaintId),
      request,
      { headers: getAuthHeaders() },
    );

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Không thể phản hồi khiếu nại.");
    }

    return response.data.result;
  },
};
