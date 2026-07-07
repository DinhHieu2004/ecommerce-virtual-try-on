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

export interface HomeContentBlockResponse {
  id: string;
  blockKey: string;
  title: string;
  subtitle?: string | null;
  body?: string | null;
  imageUrl?: string | null;
  targetUrl?: string | null;
  sortOrder?: number | null;
  status: NotificationMessageStatus;
  createdAt: string;
  updatedAt: string;
}

export async function getActiveHomeContent(): Promise<HomeContentBlockResponse[]> {
  const response = await httpClient.get<{ code: number; message?: string; result?: HomeContentBlockResponse[] }>(
    API.HOME_CONTENT.ACTIVE,
  );

  if (response.data.code !== 1000 || !response.data.result) {
    throw new Error(response.data.message || "Khong the tai noi dung home.");
  }

  return response.data.result;
}
