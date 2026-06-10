import httpClient from "../../../configurations/httpClient";
import { API } from "../../../configurations/configuration";
import type { ApiResponse, CreateShopRequest, Shop, UpdateShopRequest } from "../types";

export async function getMyShop(): Promise<Shop | null> {
  try {
    const response = await httpClient.get<ApiResponse<Shop>>(API.VENDOR.MY_SHOP);

    return response.data.result ?? null;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("Failed to load shop information.");
  }
}

export async function createShop(requestBody: CreateShopRequest): Promise<Shop> {
  try {
    const response = await httpClient.post<ApiResponse<Shop>>(API.VENDOR.CREATE_SHOP, requestBody);

    if (!response.data.result) {
      throw new Error(response.data.message || "Failed to create shop.");
    }

    return response.data.result;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("Failed to create shop.");
  }
}

export async function updateShop(requestBody: UpdateShopRequest): Promise<Shop> {
  const response = await httpClient.put<ApiResponse<Shop>>(API.VENDOR.UPDATE_SHOP, requestBody);

  if (!response.data.result) {
    throw new Error(response.data.message || "Failed to update shop.");
  }

  return response.data.result;
}

export async function updateShopAvatar(file: File): Promise<Shop> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await httpClient.put<ApiResponse<Shop>>(API.VENDOR.UPDATE_AVATAR, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  if (!response.data.result) {
    throw new Error(response.data.message || "Failed to update shop avatar.");
  }

  return response.data.result;
}

export async function deleteShop(): Promise<void> {
  await httpClient.delete<ApiResponse<void>>(API.VENDOR.DELETE_SHOP);
}
