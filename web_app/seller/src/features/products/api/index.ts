import httpClient from "../../../configurations/httpClient";
import { API } from "../../../configurations/configuration";
import type { ApiResponse, PageResponse, ProductSummary } from "../types";

export async function getProductsByShopId(
  shopId: string,
  page = 1,
  size = 20,
): Promise<PageResponse<ProductSummary>> {
  const response = await httpClient.get<ApiResponse<PageResponse<ProductSummary>>>(
    `${API.PRODUCT.BY_SHOP(shopId)}?page=${page}&size=${size}`
  );

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the tai danh sach san pham.");
  }

  return response.data.result;
}
