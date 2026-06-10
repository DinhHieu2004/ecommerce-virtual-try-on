import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type { ApiResponse, ProductSearchResult, SearchResponse, SearchShop } from "./types";

const assertResult = <T>(response: ApiResponse<T>, fallbackMessage: string): T => {
  if (response.code !== 1000 || response.result == null) {
    throw new Error(response.message || fallbackMessage);
  }

  return response.result;
};

export async function fetchSearch(keyword: string): Promise<SearchResponse> {
  const response = await httpClient.get<ApiResponse<SearchResponse>>(
    `${API.SEARCH.BASE}?keyword=${encodeURIComponent(keyword)}`,
  );
  return assertResult(response.data, "Khong the tai ket qua tim kiem.");
}

export async function fetchSearchProducts(
  params: URLSearchParams | Record<string, string | number | string[] | undefined | null>,
): Promise<ProductSearchResult> {
  const query = new URLSearchParams();

  if (params instanceof URLSearchParams) {
    params.forEach((value, key) => query.append(key, value));
  } else {
    Object.entries(params).forEach(([key, value]) => {
      if (value === undefined || value === null || value === "") {
        return;
      }
      if (Array.isArray(value)) {
        value.forEach((item) => {
          if (item !== undefined && item !== null && item !== "") {
            query.append(key, String(item));
          }
        });
        return;
      }
      query.append(key, String(value));
    });
  }

  const response = await httpClient.get<ApiResponse<ProductSearchResult>>(
    `${API.SEARCH.PRODUCTS}?${query.toString()}`,
  );
  return assertResult(response.data, "Khong the tai san pham.");
}

export async function fetchSearchShops(keyword: string): Promise<SearchShop[]> {
  const response = await httpClient.get<ApiResponse<SearchShop[]>>(
    `${API.SEARCH.SHOPS}?keyword=${encodeURIComponent(keyword)}`,
  );
  return assertResult(response.data, "Khong the tai shop.");
}
