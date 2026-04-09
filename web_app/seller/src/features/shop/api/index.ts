import httpClient from "../../../configurations/httpClient";
import { API } from "../../../configurations/configuration";
import type { ApiResponse, CreateShopRequest, Shop } from "../types";

export async function getMyShop(): Promise<Shop | null> {
  try {
    const response = await httpClient.get<ApiResponse<Shop>>(API.VENDOR.MY_SHOP);
    console.log("[getMyShop] Response:", response);
    
    if (!response.data.result) {
      throw new Error(response.data.message || "Failed to load shop information.");
    }

    return response.data.result;
  } catch (error) {
    console.error("[getMyShop] Error:", error);
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("Failed to load shop information.");
  }
}

export async function createShop(requestBody: CreateShopRequest): Promise<Shop> {
  try {
    const response = await httpClient.post<ApiResponse<Shop>>(
      API.VENDOR.CREATE_SHOP,
      requestBody
    );

    if (!response.data.result) {
      throw new Error(response.data.message || "Failed to create shop.");
    }

    return response.data.result;
  } catch (error) {
    console.error("[createShop] Error:", error);
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("Failed to create shop.");
  }
}
