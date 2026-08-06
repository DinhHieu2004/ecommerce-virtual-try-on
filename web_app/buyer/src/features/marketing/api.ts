import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";

type ApiResponse<T> = {
  code?: number;
  message?: string;
  result?: T;
};

export type CollectionStatus = "DRAFT" | "ACTIVE" | "DISABLED";
export type CollectionPlacement = "HOME_FEATURED" | "SHOP_FEATURED" | "CAMPAIGN";
export type CollectionOwnerType = "ADMIN" | "SHOP";

export interface MarketingCollectionItem {
  itemId: string;
  productId: string;
  shopId?: string | null;
  sortOrder: number;
  createdAt: string;
}

export interface MarketingCollection {
  collectionId: string;
  ownerType: CollectionOwnerType;
  ownerId?: string | null;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  targetUrl?: string | null;
  placement: CollectionPlacement;
  status: CollectionStatus;
  sortOrder?: number | null;
  items: MarketingCollectionItem[];
}

export async function getHomeCollections(): Promise<MarketingCollection[]> {
  const response = await httpClient.get<ApiResponse<MarketingCollection[]>>(API.MARKETING.HOME_COLLECTIONS);

  if (response.data.code !== 1000 || !response.data.result) {
    throw new Error(response.data.message || "Khong the tai bo suu tap.");
  }

  return response.data.result;
}

export async function getCollectionDetail(collectionId: string): Promise<MarketingCollection> {
  const response = await httpClient.get<ApiResponse<MarketingCollection>>(API.MARKETING.COLLECTION_DETAIL(collectionId));

  if (response.data.code !== 1000 || !response.data.result) {
    throw new Error(response.data.message || "Khong the tai bo suu tap.");
  }

  return response.data.result;
}

export async function getShopCollections(shopId: string): Promise<MarketingCollection[]> {
  const response = await httpClient.get<ApiResponse<MarketingCollection[]>>(API.MARKETING.SHOP_COLLECTIONS(shopId));

  if (response.data.code !== 1000 || !response.data.result) {
    throw new Error(response.data.message || "Khong the tai bo suu tap cua shop.");
  }

  return response.data.result;
}
