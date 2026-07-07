import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type { Product } from "../flash-sale/types";
import type { ShopDetail } from "./types";

type ApiResponse<T> = {
  code?: number;
  message?: string;
  result?: T;
};

type PageResponse<T> = {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalElements: number;
  data: T[];
};

export async function fetchShopDetail(shopId: string): Promise<ShopDetail> {
  const response = await httpClient.get<ApiResponse<ShopDetail>>(API.VENDOR.SHOP_DETAIL(shopId));

  if (response.data.code !== 1000 || !response.data.result) {
    throw new Error(response.data.message || "Khong the tai thong tin shop.");
  }

  return response.data.result;
}

export async function fetchFeaturedShops(limit = 6): Promise<ShopDetail[]> {
  const response = await httpClient.get<ApiResponse<ShopDetail[]>>(
    `${API.VENDOR.FEATURED_SHOPS}?limit=${limit}`,
  );

  if (response.data.code !== 1000 || !response.data.result) {
    throw new Error(response.data.message || "Khong the tai shop noi bat.");
  }

  return response.data.result;
}

export async function fetchShopProducts(
  shopId: string,
  page = 1,
  size = 12,
): Promise<PageResponse<Product>> {
  const response = await httpClient.get<ApiResponse<PageResponse<Product>>>(
    `${API.PRODUCT.BY_SHOP(shopId)}?page=${page}&size=${size}`,
  );

  if (response.data.code !== 1000 || !response.data.result) {
    throw new Error(response.data.message || "Khong the tai san pham cua shop.");
  }

  return response.data.result;
}
