import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type { ApiResponse } from "../auth/api";

export type NotificationMessageStatus = "DRAFT" | "ACTIVE" | "DISABLED";

export interface NotificationMessageResponse {
  id: string;
  title: string;
  body: string;
  targetUrl?: string | null;
  status: NotificationMessageStatus;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationMessageRequest {
  title: string;
  body: string;
  targetUrl?: string | null;
}

type FileUploadResponse = {
  originalFileName: string;
  url: string;
};

export interface BannerResponse {
  id: string;
  imageUrl: string;
  targetUrl?: string | null;
  status: NotificationMessageStatus;
  createdAt: string;
  updatedAt: string;
}

export interface BannerRequest {
  imageUrl: string;
  targetUrl?: string | null;
}

const uploadImageFile = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await httpClient.post<ApiResponse<FileUploadResponse>>(API.BANNER.UPLOAD, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  if (response.data.code !== 1000 || !response.data.result?.url) {
    throw new Error(response.data.message || "Khong the upload anh.");
  }

  return response.data.result.url;
};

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

export const notificationApi = {
  list: async (): Promise<NotificationMessageResponse[]> => {
    const response = await httpClient.get<ApiResponse<NotificationMessageResponse[]>>(API.NOTIFICATION.ADMIN_BASE, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai danh sach thong bao.");
    }
    return response.data.result;
  },

  active: async (): Promise<NotificationMessageResponse[]> => {
    const response = await httpClient.get<ApiResponse<NotificationMessageResponse[]>>(API.NOTIFICATION.ACTIVE);
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai thong bao cong khai.");
    }
    return response.data.result;
  },

  create: async (request: NotificationMessageRequest): Promise<NotificationMessageResponse> => {
    const response = await httpClient.post<ApiResponse<NotificationMessageResponse>>(API.NOTIFICATION.ADMIN_BASE, request, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tao thong bao.");
    }
    return response.data.result;
  },

  update: async (messageId: string, request: NotificationMessageRequest): Promise<NotificationMessageResponse> => {
    const response = await httpClient.put<ApiResponse<NotificationMessageResponse>>(API.NOTIFICATION.ADMIN_DETAIL(messageId), request, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the cap nhat thong bao.");
    }
    return response.data.result;
  },

  activate: async (messageId: string): Promise<NotificationMessageResponse> => {
    const response = await httpClient.post<ApiResponse<NotificationMessageResponse>>(API.NOTIFICATION.ADMIN_ACTIVATE(messageId), {}, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the kich hoat thong bao.");
    }
    return response.data.result;
  },

  deactivate: async (messageId: string): Promise<NotificationMessageResponse> => {
    const response = await httpClient.post<ApiResponse<NotificationMessageResponse>>(API.NOTIFICATION.ADMIN_DEACTIVATE(messageId), {}, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tam dung thong bao.");
    }
    return response.data.result;
  },

  delete: async (messageId: string): Promise<void> => {
    const response = await httpClient.delete<ApiResponse<void>>(API.NOTIFICATION.ADMIN_DETAIL(messageId), {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Khong the xoa thong bao.");
    }
  },
};

export const bannerApi = {
  uploadImage: uploadImageFile,

  list: async (): Promise<BannerResponse[]> => {
    const response = await httpClient.get<ApiResponse<BannerResponse[]>>(API.BANNER.ADMIN_BASE, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai danh sach banner.");
    }
    return response.data.result;
  },

  create: async (request: BannerRequest): Promise<BannerResponse> => {
    const response = await httpClient.post<ApiResponse<BannerResponse>>(API.BANNER.ADMIN_BASE, request, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tao banner.");
    }
    return response.data.result;
  },

  update: async (bannerId: string, request: BannerRequest): Promise<BannerResponse> => {
    const response = await httpClient.put<ApiResponse<BannerResponse>>(API.BANNER.ADMIN_DETAIL(bannerId), request, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the cap nhat banner.");
    }
    return response.data.result;
  },

  activate: async (bannerId: string): Promise<BannerResponse> => {
    const response = await httpClient.post<ApiResponse<BannerResponse>>(API.BANNER.ADMIN_ACTIVATE(bannerId), {}, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the kich hoat banner.");
    }
    return response.data.result;
  },

  deactivate: async (bannerId: string): Promise<BannerResponse> => {
    const response = await httpClient.post<ApiResponse<BannerResponse>>(API.BANNER.ADMIN_DEACTIVATE(bannerId), {}, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tam dung banner.");
    }
    return response.data.result;
  },

  delete: async (bannerId: string): Promise<void> => {
    const response = await httpClient.delete<ApiResponse<void>>(API.BANNER.ADMIN_DETAIL(bannerId), {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Khong the xoa banner.");
    }
  },
};
