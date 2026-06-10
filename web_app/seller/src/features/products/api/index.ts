import httpClient from "../../../configurations/httpClient";
import { API } from "../../../configurations/configuration";
import type {
  BrandOption,
  ApiResponse,
  CategoryOption,
  CreatedProduct,
  ProductDetailResponse,
  PageResponse,
  ShippingProviderOption,
  ProductSummary,
} from "../types";

export async function getProductsByShopId(
  shopId: string,
  page = 1,
  size = 10,
): Promise<PageResponse<ProductSummary>> {
  const response = await httpClient.get<ApiResponse<PageResponse<ProductSummary>>>(
    `${API.PRODUCT.BY_SHOP(shopId)}?page=${page}&size=${size}`
  );

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the tai danh sach san pham.");
  }

  return response.data.result;
}

export async function getProductCategories(): Promise<CategoryOption[]> {
  const response = await httpClient.get<ApiResponse<CategoryOption[]>>(API.PRODUCT.CATEGORIES);

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the tai danh sach danh muc.");
  }

  return response.data.result;
}

export async function getBrands(): Promise<BrandOption[]> {
  const response = await httpClient.get<ApiResponse<BrandOption[]>>(API.PRODUCT.BRANDS);

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the tai danh sach brand.");
  }

  return response.data.result;
}

export async function getShippingProviders(): Promise<ShippingProviderOption[]> {
  const response = await httpClient.get<ApiResponse<ShippingProviderOption[]>>(
    API.PRODUCT.SHIPPING_PROVIDERS,
  );

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the tai danh sach shipping provider.");
  }

  return response.data.result;
}

export async function getProductById(productId: string): Promise<ProductDetailResponse> {
  const response = await httpClient.get<ApiResponse<ProductDetailResponse>>(API.PRODUCT.DETAIL(productId));

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the tai chi tiet san pham.");
  }

  return response.data.result;
}

export async function createProduct(formData: FormData): Promise<CreatedProduct> {
  const response = await httpClient.post<ApiResponse<CreatedProduct>>(API.PRODUCT.CREATE, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the tao san pham.");
  }

  return response.data.result;
}

export async function updateProduct(
  productId: string,
  formData: FormData,
): Promise<ProductDetailResponse> {
  const response = await httpClient.put<ApiResponse<ProductDetailResponse>>(
    API.PRODUCT.UPDATE(productId),
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the cap nhat san pham.");
  }

  return response.data.result;
}

export async function deleteProduct(productId: string): Promise<void> {
  const response = await httpClient.delete<ApiResponse<void>>(API.PRODUCT.DETAIL(productId));

  if (response.data.code && response.data.code >= 400) {
    throw new Error(response.data.message || "Khong the xoa san pham.");
  }
}
