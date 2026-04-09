export interface ProductSummary {
  productId: string;
  productName: string;
  imageUrl?: string | null;
  priceFrom?: number | null;
  originalPriceFrom?: number | null;
  onPromotion: boolean;
  ratingCount: number;
  ratingAverage: number;
}

export interface PageResponse<T> {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalElements: number;
  data: T[];
}

export interface ApiResponse<T> {
  code?: number;
  message?: string;
  result?: T;
}
