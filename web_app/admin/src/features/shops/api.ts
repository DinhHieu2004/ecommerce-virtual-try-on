import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type { ApiResponse } from "../auth/api";

export type ShopStatus = "PENDING" | "ACTIVE" | "BLOCKED";

export interface ShopResponse {
  shopId: string;
  ownerId: string;
  name: string;
  description?: string | null;
  avatar?: string | null;
  location?: string | null;
  ratingCount?: number | null;
  ratingAverage?: number | null;
  status: ShopStatus;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export const shopApi = {
  getShops: async (): Promise<ShopResponse[]> => {
    const response = await httpClient.get<ApiResponse<ShopResponse[]>>(API.SHOP.ADMIN_BASE);
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Unable to load shops.");
    }
    return response.data.result;
  },

  updateStatus: async (shopId: string, status: ShopStatus): Promise<ShopResponse> => {
    const response = await httpClient.patch<ApiResponse<ShopResponse>>(API.SHOP.ADMIN_STATUS(shopId), { status });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Unable to update shop status.");
    }
    return response.data.result;
  },
};
