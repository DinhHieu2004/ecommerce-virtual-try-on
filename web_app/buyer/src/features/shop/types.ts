export interface ShopDetail {
  shopId: string;
  ownerId: string;
  name: string;
  description?: string | null;
  avatar?: string | null;
  ratingCount?: number | null;
  ratingAverage?: number | null;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}
