export interface ApiResponse<T> {
  code?: number;
  message?: string;
  result?: T;
}

export interface Shop {
  shopId: string;
  ownerId: string;
  name: string;
  description?: string | null;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateShopRequest {
  name: string;
  description?: string;
}
