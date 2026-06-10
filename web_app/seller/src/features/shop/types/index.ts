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
  location?: string | null;
  avatar?: string | null;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateShopRequest {
  name: string;
  description?: string;
  location?: string;
}

export interface UpdateShopRequest {
  name: string;
  description?: string;
  location?: string;
}
