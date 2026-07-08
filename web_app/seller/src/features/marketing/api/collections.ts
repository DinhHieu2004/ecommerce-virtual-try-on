import httpClient from "../../../configurations/httpClient";
import { API } from "../../../configurations/configuration";

export type CollectionPlacement = "HOME_FEATURED" | "SHOP_FEATURED" | "CAMPAIGN";
export type CollectionStatus = "DRAFT" | "ACTIVE" | "DISABLED";

export interface CollectionItem {
  itemId: string;
  productId: string;
  shopId?: string | null;
  sortOrder: number;
}

export interface Collection {
  collectionId: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  targetUrl?: string | null;
  placement: CollectionPlacement;
  status: CollectionStatus;
  sortOrder?: number | null;
  items: CollectionItem[];
}

export interface CollectionPayload {
  title: string;
  subtitle?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  targetUrl?: string | null;
  placement: CollectionPlacement;
  status?: CollectionStatus;
  sortOrder?: number | null;
  shopId: string;
}

type ApiResponse<T> = {
  code?: number;
  message?: string;
  result?: T;
};

type FileUploadResponse = {
  originalFileName: string;
  url: string;
};

const assertResult = <T>(response: ApiResponse<T>, fallbackMessage: string): T => {
  if (response.code !== 1000 || response.result == null) {
    throw new Error(response.message || fallbackMessage);
  }
  return response.result;
};

export async function uploadCollectionImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await httpClient.post<ApiResponse<FileUploadResponse>>(API.MARKETING.COLLECTION_UPLOAD_IMAGE, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return assertResult(response.data, "Khong the upload anh collection.").url;
}

export async function listCollections(shopId: string): Promise<Collection[]> {
  const response = await httpClient.get<ApiResponse<Collection[]>>(API.MARKETING.COLLECTIONS, {
    params: { shopId },
  });
  return assertResult(response.data, "Khong the tai bo suu tap.");
}

export async function createCollection(payload: CollectionPayload): Promise<Collection> {
  const response = await httpClient.post<ApiResponse<Collection>>(API.MARKETING.COLLECTIONS, payload);
  return assertResult(response.data, "Khong the tao bo suu tap.");
}

export async function updateCollection(collectionId: string, payload: CollectionPayload): Promise<Collection> {
  const response = await httpClient.put<ApiResponse<Collection>>(API.MARKETING.COLLECTION_DETAIL(collectionId), payload);
  return assertResult(response.data, "Khong the cap nhat bo suu tap.");
}

export async function deleteCollection(collectionId: string): Promise<void> {
  const response = await httpClient.delete<ApiResponse<void>>(API.MARKETING.COLLECTION_DETAIL(collectionId));
  if (response.data.code !== 1000) {
    throw new Error(response.data.message || "Khong the xoa bo suu tap.");
  }
}

export async function addCollectionProduct(
  collectionId: string,
  payload: { productId: string; shopId: string; sortOrder?: number | null },
): Promise<Collection> {
  const response = await httpClient.post<ApiResponse<Collection>>(API.MARKETING.COLLECTION_PRODUCTS(collectionId), payload);
  return assertResult(response.data, "Khong the them san pham vao bo suu tap.");
}

export async function removeCollectionProduct(collectionId: string, productId: string): Promise<Collection> {
  const response = await httpClient.delete<ApiResponse<Collection>>(
    API.MARKETING.COLLECTION_PRODUCT_DETAIL(collectionId, productId),
  );
  return assertResult(response.data, "Khong the xoa san pham khoi bo suu tap.");
}
