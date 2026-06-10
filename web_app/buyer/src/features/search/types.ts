export interface SearchProduct {
  productId: string;
  shopId: string;
  name: string;
  category?: string | null;
  brand?: string | null;
  location?: string | null;
  imageUrl?: string | null;
  priceFrom?: number | null;
  originalPriceFrom?: number | null;
  onPromotion?: boolean | null;
  promotionType?: string | null;
  ratingCount?: number | null;
  ratingAverage?: number | null;
  attributes?: Record<string, unknown> | null;
}

export interface SearchShop {
  shopId: string;
  shopName: string;
  categories: string[];
  keywords: string[];
  topProducts: string[];
}

export interface SearchResponse {
  products: SearchProduct[];
  shops: SearchShop[];
}

export interface ProductSearchResult {
  products: SearchProduct[];
  filters: Record<string, string[]>;
  minPrice?: number | null;
  maxPrice?: number | null;
  minRating?: number | null;
  maxRating?: number | null;
}

export interface ApiResponse<T> {
  code?: number;
  message?: string;
  result?: T;
}
