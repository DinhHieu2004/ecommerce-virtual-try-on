import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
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

export async function getActiveMessages(): Promise<NotificationMessageResponse[]> {
  const response = await httpClient.get<{ code: number; message?: string; result?: NotificationMessageResponse[] }>(
    API.NOTIFICATION.ACTIVE,
  );

  if (response.data.code !== 1000 || !response.data.result) {
    throw new Error(response.data.message || "Khong the tai thong bao.");
  }

  return response.data.result;
}

export interface BannerResponse {
  id: string;
  imageUrl: string;
  targetUrl?: string | null;
  status: NotificationMessageStatus;
  createdAt: string;
  updatedAt: string;
}

export async function getActiveBanners(): Promise<BannerResponse[]> {
  const response = await httpClient.get<{ code: number; message?: string; result?: BannerResponse[] }>(
    API.BANNER.ACTIVE,
  );

  if (response.data.code !== 1000 || !response.data.result) {
    throw new Error(response.data.message || "Khong the tai banner.");
  }

  return response.data.result;
}
