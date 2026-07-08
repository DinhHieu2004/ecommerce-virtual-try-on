import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type { ApiResponse } from "../auth/api";

export interface PromotionItemResponse {
  promotionItemId: string;
  productId: string;
  variantId: string;
  originalPrice: number;
  promotionalPrice: number;
  stockLimit: number;
  soldQuantity: number;
  availableStock: number;
}

export interface PromotionResponse {
  promotionId: string;
  name: string;
  description?: string | null;
  type: "NORMAL" | "FLASH_SALE";
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  startTime: string;
  endTime: string;
  status: "DRAFT" | "SCHEDULED" | "ACTIVE" | "DISABLED";
  perUserLimit?: number | null;
  flashSalePreloaded?: boolean | null;
  items: PromotionItemResponse[];
}

export interface VoucherResponse {
  voucherId: string;
  code: string;
  name: string;
  description?: string | null;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  minOrderValue?: number | null;
  maxDiscountAmount?: number | null;
  usageLimit?: number | null;
  usedCount?: number | null;
  remainingUsage?: number | null;
  perUserLimit?: number | null;
  startTime: string;
  endTime: string;
  status: "DRAFT" | "SCHEDULED" | "ACTIVE" | "DISABLED" | "EXPIRED";
  createdAt: string;
  updatedAt: string;
}

export interface PromotionItemRequest {
  productId: string;
  variantId: string;
  originalPrice: number;
  stockLimit?: number;
}

export interface PromotionUpsertRequest {
  type: "NORMAL" | "FLASH_SALE";
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  startTime: string;
  endTime: string;
  name: string;
  description?: string;
  perUserLimit?: number;
  items: PromotionItemRequest[];
}

export interface VoucherUpsertRequest {
  code: string;
  name: string;
  description?: string;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  minOrderValue?: number | null;
  maxDiscountAmount?: number | null;
  usageLimit?: number | null;
  perUserLimit?: number | null;
  startTime: string;
  endTime: string;
}

export interface CollectionItemResponse {
  itemId: string;
  productId: string;
  shopId?: string | null;
  sortOrder: number;
  createdAt: string;
}

export interface CollectionResponse {
  collectionId: string;
  ownerType: "ADMIN" | "SHOP";
  ownerId?: string | null;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  targetUrl?: string | null;
  placement: "HOME_FEATURED" | "SHOP_FEATURED" | "CAMPAIGN";
  status: "DRAFT" | "ACTIVE" | "DISABLED";
  sortOrder?: number | null;
  items: CollectionItemResponse[];
}

export interface CollectionUpsertRequest {
  title: string;
  subtitle?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  targetUrl?: string | null;
  placement: "HOME_FEATURED" | "SHOP_FEATURED" | "CAMPAIGN";
  status?: "DRAFT" | "ACTIVE" | "DISABLED";
  sortOrder?: number | null;
}

export interface CollectionItemRequest {
  productId: string;
  shopId?: string | null;
  sortOrder?: number | null;
}

export interface CollectionProductDetail {
  productId: string;
  shopId?: string | null;
  productName?: string | null;
  imageUrl?: string | null;
  priceFrom?: number | null;
  images?: Array<{ imageUrl?: string | null }>;
  variants?: Array<{ price?: number | string | null; stockQuantity?: number | null; variantImage?: string | null }>;
}

export interface ProductPageResponse<T> {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalElements: number;
  data: T[];
}

type FileUploadResponse = {
  originalFileName: string;
  url: string;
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

export const promotionApi = {
  list: async (params?: { type?: string; status?: string }): Promise<PromotionResponse[]> => {
    const searchParams = new URLSearchParams();
    if (params?.type) searchParams.set("type", params.type);
    if (params?.status) searchParams.set("status", params.status);
    const query = searchParams.toString();
    const url = query ? `${API.PROMOTION.BASE}?${query}` : API.PROMOTION.BASE;
    const response = await httpClient.get<ApiResponse<PromotionResponse[]>>(url, { headers: getAuthHeaders() });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai danh sach promotion.");
    }
    return response.data.result;
  },

  detail: async (promotionId: string): Promise<PromotionResponse> => {
    const response = await httpClient.get<ApiResponse<PromotionResponse>>(API.PROMOTION.DETAIL(promotionId), {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai chi tiet promotion.");
    }
    return response.data.result;
  },

  create: async (request: PromotionUpsertRequest): Promise<PromotionResponse> => {
    const response = await httpClient.post<ApiResponse<PromotionResponse>>(API.PROMOTION.BASE, request, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tao promotion.");
    }
    return response.data.result;
  },

  update: async (promotionId: string, request: PromotionUpsertRequest): Promise<PromotionResponse> => {
    const response = await httpClient.put<ApiResponse<PromotionResponse>>(API.PROMOTION.DETAIL(promotionId), request, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the cap nhat promotion.");
    }
    return response.data.result;
  },

  activate: async (promotionId: string): Promise<PromotionResponse> => {
    const response = await httpClient.post<ApiResponse<PromotionResponse>>(API.PROMOTION.ACTIVATE(promotionId), {}, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the kich hoat promotion.");
    }
    return response.data.result;
  },

  deactivate: async (promotionId: string): Promise<PromotionResponse> => {
    const response = await httpClient.post<ApiResponse<PromotionResponse>>(API.PROMOTION.DEACTIVATE(promotionId), {}, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the vo hieu hoa promotion.");
    }
    return response.data.result;
  },

  delete: async (promotionId: string): Promise<void> => {
    const response = await httpClient.delete<ApiResponse<void>>(API.PROMOTION.DETAIL(promotionId), {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Khong the xoa promotion.");
    }
  },
};

export const voucherApi = {
  list: async (): Promise<VoucherResponse[]> => {
    const response = await httpClient.get<ApiResponse<VoucherResponse[]>>(API.VOUCHER.BASE, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai danh sach voucher.");
    }
    return response.data.result;
  },

  detail: async (voucherId: string): Promise<VoucherResponse> => {
    const response = await httpClient.get<ApiResponse<VoucherResponse>>(API.VOUCHER.DETAIL(voucherId), {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai chi tiet voucher.");
    }
    return response.data.result;
  },

  create: async (request: VoucherUpsertRequest): Promise<VoucherResponse> => {
    const response = await httpClient.post<ApiResponse<VoucherResponse>>(API.VOUCHER.BASE, request, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tao voucher.");
    }
    return response.data.result;
  },

  update: async (voucherId: string, request: VoucherUpsertRequest): Promise<VoucherResponse> => {
    const response = await httpClient.put<ApiResponse<VoucherResponse>>(API.VOUCHER.DETAIL(voucherId), request, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the cap nhat voucher.");
    }
    return response.data.result;
  },

  activate: async (voucherId: string): Promise<VoucherResponse> => {
    const response = await httpClient.post<ApiResponse<VoucherResponse>>(API.VOUCHER.ACTIVATE(voucherId), {}, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the kich hoat voucher.");
    }
    return response.data.result;
  },

  deactivate: async (voucherId: string): Promise<VoucherResponse> => {
    const response = await httpClient.post<ApiResponse<VoucherResponse>>(API.VOUCHER.DEACTIVATE(voucherId), {}, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the vo hieu hoa voucher.");
    }
    return response.data.result;
  },

  delete: async (voucherId: string): Promise<void> => {
    const response = await httpClient.delete<ApiResponse<void>>(API.VOUCHER.DETAIL(voucherId), {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Khong the xoa voucher.");
    }
  },
};

export const collectionApi = {
  uploadImage: async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await httpClient.post<ApiResponse<FileUploadResponse>>(API.COLLECTION.ADMIN_UPLOAD_IMAGE, formData, {
      headers: {
        ...getAuthHeaders(),
        "Content-Type": "multipart/form-data",
      },
    });
    if (response.data.code !== 1000 || !response.data.result?.url) {
      throw new Error(response.data.message || "Khong the upload anh collection.");
    }
    return response.data.result.url;
  },

  list: async (): Promise<CollectionResponse[]> => {
    const response = await httpClient.get<ApiResponse<CollectionResponse[]>>(API.COLLECTION.ADMIN_BASE, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai danh sach collection.");
    }
    return response.data.result;
  },

  create: async (request: CollectionUpsertRequest): Promise<CollectionResponse> => {
    const response = await httpClient.post<ApiResponse<CollectionResponse>>(API.COLLECTION.ADMIN_BASE, request, {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tao collection.");
    }
    return response.data.result;
  },

  update: async (collectionId: string, request: CollectionUpsertRequest): Promise<CollectionResponse> => {
    const response = await httpClient.put<ApiResponse<CollectionResponse>>(
      API.COLLECTION.ADMIN_DETAIL(collectionId),
      request,
      { headers: getAuthHeaders() },
    );
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the cap nhat collection.");
    }
    return response.data.result;
  },

  activate: async (collectionId: string): Promise<CollectionResponse> => {
    const response = await httpClient.post<ApiResponse<CollectionResponse>>(
      API.COLLECTION.ADMIN_ACTIVATE(collectionId),
      {},
      { headers: getAuthHeaders() },
    );
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the kich hoat collection.");
    }
    return response.data.result;
  },

  deactivate: async (collectionId: string): Promise<CollectionResponse> => {
    const response = await httpClient.post<ApiResponse<CollectionResponse>>(
      API.COLLECTION.ADMIN_DEACTIVATE(collectionId),
      {},
      { headers: getAuthHeaders() },
    );
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tat collection.");
    }
    return response.data.result;
  },

  delete: async (collectionId: string): Promise<void> => {
    const response = await httpClient.delete<ApiResponse<void>>(API.COLLECTION.ADMIN_DETAIL(collectionId), {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Khong the xoa collection.");
    }
  },

  addProduct: async (collectionId: string, request: CollectionItemRequest): Promise<CollectionResponse> => {
    const response = await httpClient.post<ApiResponse<CollectionResponse>>(
      API.COLLECTION.ADMIN_PRODUCTS(collectionId),
      request,
      { headers: getAuthHeaders() },
    );
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the them san pham vao collection.");
    }
    return response.data.result;
  },

  removeProduct: async (collectionId: string, productId: string): Promise<CollectionResponse> => {
    const response = await httpClient.delete<ApiResponse<CollectionResponse>>(
      API.COLLECTION.ADMIN_PRODUCT_DETAIL(collectionId, productId),
      { headers: getAuthHeaders() },
    );
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the xoa san pham khoi collection.");
    }
    return response.data.result;
  },

  getProduct: async (productId: string): Promise<CollectionProductDetail> => {
    const response = await httpClient.get<ApiResponse<CollectionProductDetail>>(API.PRODUCT.DETAIL(productId), {
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai chi tiet san pham.");
    }
    return response.data.result;
  },

  listProducts: async (page = 1, size = 80): Promise<CollectionProductDetail[]> => {
    const response = await httpClient.get<ApiResponse<ProductPageResponse<CollectionProductDetail>>>(API.PRODUCT.BASE, {
      params: { page, size },
      headers: getAuthHeaders(),
    });
    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Khong the tai danh sach san pham.");
    }
    return response.data.result.data ?? [];
  },
};
