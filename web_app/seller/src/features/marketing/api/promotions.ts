import httpClient from "../../../configurations/httpClient";
import { API } from "../../../configurations/configuration";
import type {
  FlashSale,
  Promotion,
  PromotionStatus,
  PromotionType,
  PromotionUpsertPayload,
} from "../types/promotion";

type PromotionResponse = {
  promotionId: string;
  name: string;
  description?: string;
  type: PromotionType;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  startTime: string;
  endTime: string;
  status: PromotionStatus;
  perUserLimit?: number;
  flashSalePreloaded?: boolean;
  items?: Array<{
    promotionItemId: string;
    productId: string;
    variantId: string;
    originalPrice: number;
    promotionalPrice: number;
    stockLimit?: number;
    soldQuantity?: number;
    availableStock?: number;
  }>;
};

function normalizePromotion(source: PromotionResponse): Promotion {
  return {
    id: source.promotionId,
    name: source.name,
    description: source.description,
    type: source.type,
    discountType: source.discountType,
    discountValue: Number(source.discountValue ?? 0),
    startTime: source.startTime,
    endTime: source.endTime,
    status: source.status,
    perUserLimit: source.perUserLimit,
    flashSalePreloaded: source.flashSalePreloaded,
    items: (source.items ?? []).map((item) => ({
      promotionItemId: item.promotionItemId,
      productId: item.productId,
      variantId: item.variantId,
      originalPrice: Number(item.originalPrice ?? 0),
      promotionalPrice: Number(item.promotionalPrice ?? 0),
      stockLimit: item.stockLimit,
      soldQuantity: item.soldQuantity,
      availableStock: item.availableStock,
    })),
  };
}

function normalizeFlashSale(promotion: Promotion): FlashSale | null {
  const item = promotion.items[0];
  if (!item) {
    return null;
  }

  return {
    id: promotion.id,
    name: promotion.name,
    productId: item.productId,
    variantId: item.variantId,
    originalPrice: item.originalPrice,
    flashPrice: item.promotionalPrice,
    stockLimit: item.stockLimit ?? 0,
    availableStock: item.availableStock,
    perUserLimit: promotion.perUserLimit,
    startTime: promotion.startTime,
    endTime: promotion.endTime,
    status: promotion.status,
    discountType: promotion.discountType,
    discountValue: promotion.discountValue,
  };
}

export async function listPromotions(params: { type?: PromotionType; status?: PromotionStatus } = {}): Promise<Promotion[]> {
  const response = await httpClient.get(API.MARKETING.PROMOTIONS, { params });
  return ((response.data?.result ?? []) as PromotionResponse[]).map(normalizePromotion);
}

export async function getPromotion(promotionId: string): Promise<Promotion> {
  const response = await httpClient.get(`${API.MARKETING.PROMOTIONS}/${promotionId}`);
  return normalizePromotion(response.data?.result as PromotionResponse);
}

export async function createPromotion(payload: PromotionUpsertPayload): Promise<Promotion> {
  const response = await httpClient.post(API.MARKETING.PROMOTIONS, payload);
  return normalizePromotion(response.data?.result as PromotionResponse);
}

export async function updatePromotion(promotionId: string, payload: PromotionUpsertPayload): Promise<Promotion> {
  const response = await httpClient.put(`${API.MARKETING.PROMOTIONS}/${promotionId}`, payload);
  return normalizePromotion(response.data?.result as PromotionResponse);
}

export async function deletePromotion(promotionId: string) {
  await httpClient.delete(`${API.MARKETING.PROMOTIONS}/${promotionId}`);
}

export async function activatePromotion(promotionId: string): Promise<Promotion> {
  const response = await httpClient.post(`${API.MARKETING.PROMOTIONS}/${promotionId}/activate`);
  return normalizePromotion(response.data?.result as PromotionResponse);
}

export async function deactivatePromotion(promotionId: string): Promise<Promotion> {
  const response = await httpClient.post(`${API.MARKETING.PROMOTIONS}/${promotionId}/deactivate`);
  return normalizePromotion(response.data?.result as PromotionResponse);
}

export async function listFlashSales(): Promise<FlashSale[]> {
  const promotions = await listPromotions({ type: "FLASH_SALE" });
  return promotions.map(normalizeFlashSale).filter((item): item is FlashSale => Boolean(item));
}

export async function getFlashSale(id: string): Promise<FlashSale> {
  const promotion = await getPromotion(id);
  const flashSale = normalizeFlashSale(promotion);
  if (!flashSale) {
    throw new Error("Khong tim thay flash sale hop le.");
  }
  return flashSale;
}

export async function createFlashSale(payload: PromotionUpsertPayload): Promise<Promotion> {
  return createPromotion(payload);
}

export async function updateFlashSale(id: string, payload: PromotionUpsertPayload): Promise<Promotion> {
  return updatePromotion(id, payload);
}

export async function deleteFlashSale(id: string) {
  await deletePromotion(id);
}

export async function activateFlashSale(id: string): Promise<Promotion> {
  return activatePromotion(id);
}

export async function deactivateFlashSale(id: string): Promise<Promotion> {
  return deactivatePromotion(id);
}
