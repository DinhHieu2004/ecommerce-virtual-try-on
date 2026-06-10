export interface ReviewResponse {
  id: string;
  orderItemId: string;
  productId: string;
  shopId: string;
  userId: string;
  commenterName?: string | null;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReviewRequest {
  orderItemId: string;
  productId: string;
  shopId: string;
  rating: number;
  comment?: string | null;
}

export interface UpdateReviewRequest {
  shopId: string;
  rating: number;
  comment?: string | null;
}

export interface ApiResponse<T> {
  code: number;
  message?: string;
  result?: T;
}
