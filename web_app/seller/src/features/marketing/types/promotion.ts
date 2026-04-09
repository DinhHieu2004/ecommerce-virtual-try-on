export type DiscountType = "PERCENTAGE" | "FIXED_AMOUNT";
export type PromotionType = "NORMAL" | "FLASH_SALE";
export type PromotionStatus = "SCHEDULED" | "ACTIVE" | "DISABLED" | "DRAFT";

export interface ProductVariantOption {
  productId: string;
  productName: string;
  variantId: string;
  variantName: string;
  originalPrice: number;
  stockQuantity?: number;
  imageUrl?: string;
}

export interface PromotionItem {
  promotionItemId?: string;
  productId: string;
  variantId: string;
  originalPrice: number;
  promotionalPrice: number;
  stockLimit?: number;
  soldQuantity?: number;
  availableStock?: number;
}

export interface Promotion {
  id: string;
  name: string;
  description?: string;
  type: PromotionType;
  discountType: DiscountType;
  discountValue: number;
  items: PromotionItem[];
  startTime: string;
  endTime: string;
  perUserLimit?: number;
  status: PromotionStatus;
  flashSalePreloaded?: boolean;
}

export interface FlashSale {
  id: string;
  name: string;
  productId: string;
  productName?: string;
  variantId: string;
  variantName?: string;
  originalPrice: number;
  flashPrice: number;
  stockLimit: number;
  availableStock?: number;
  perUserLimit?: number;
  startTime: string;
  endTime: string;
  status: PromotionStatus;
  discountType: DiscountType;
  discountValue: number;
}

export interface PromotionUpsertPayload {
  type: PromotionType;
  name: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  startTime: string;
  endTime: string;
  perUserLimit?: number;
  items: Array<{
    productId: string;
    variantId: string;
    originalPrice: number;
    stockLimit?: number;
  }>;
}
