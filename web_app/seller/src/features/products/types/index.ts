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

export interface CategoryOption {
  categoryId: string;
  categoryName: string;
  urlImage?: string | null;
  categoryPath?: string | null;
  tryOnType?: string | null;
  level?: number | null;
  parent?: CategoryOption | null;
  children?: CategoryOption[];
}

export interface BrandOption {
  brandId: string;
  brandName: string;
}

export interface ShippingProviderOption {
  providerId: string;
  providerName: string;
  serviceType?: string | null;
  isEnabled?: boolean | null;
}

export interface ProductAttributeForm {
  id: string;
  attributeName: string;
  attributeValue: string;
}

export interface ProductClassificationOptionForm {
  id: string;
  optionName: string;
  optionImage: string;
  displayOrder: string;
}

export interface ProductClassificationForm {
  id: string;
  classificationName: string;
  classificationLevel: "_1" | "_2";
  options: ProductClassificationOptionForm[];
}

export interface ProductVariantForm {
  key: string;
  sku: string;
  price: string;
  stockQuantity: string;
  variantImage: File | null;
  variantImagePreview: string | null;
}

export interface CreateProductPayload {
  shopId: string;
  categoryId: string | null;
  brandId: string | null;
  productName: string;
  description: string | null;
  gtin: string | null;
  originCountry: string | null;
  warrantyType: string | null;
  warrantyPeriod: string | null;
  manufacturingDate: string | null;
  isPreorder: boolean;
  preorderDays: number | null;
  attributes: Array<{
    attributeName: string;
    attributeValue: string;
  }>;
  classifications: Array<{
    classificationName: string;
    classificationLevel: "_1" | "_2";
    options: Array<{
      optionName: string;
      optionImage: string | null;
      displayOrder: number;
    }>;
  }>;
  variants: Array<{
    sku: string;
    price: number;
    stockQuantity: number;
    variantImage: string | null;
    options: Array<{
      classificationName: string;
      optionName: string;
    }>;
  }>;
  shipping: {
    packageLength: number | null;
    packageWidth: number | null;
    packageHeight: number | null;
    packageWeight: number | null;
  } | null;
  shippingProviderIds: string[];
}

export interface CreatedProduct {
  productId: string;
  productName?: string;
  shopId?: string;
  description?: string;
}

export interface ProductDetailImage {
  imageId?: string;
  imageUrl?: string | null;
  imageType?: string | null;
  displayOrder?: number | null;
  aspectRatio?: string | null;
}

export interface ProductDetailAttribute {
  attributeId?: string;
  attributeName?: string | null;
  attributeValue?: string | null;
}

export interface ProductDetailClassificationOption {
  optionId?: string;
  optionName?: string | null;
  optionImage?: string | null;
  displayOrder?: number | null;
}

export interface ProductDetailClassification {
  classificationId?: string;
  classificationName?: string | null;
  classificationLevel?: "_1" | "_2" | null;
  options?: ProductDetailClassificationOption[];
}

export interface ProductDetailVariantOption {
  variantOptionId?: string;
  option?: ProductDetailClassificationOption | null;
}

export interface ProductDetailVariant {
  variantId?: string;
  price?: number | string | null;
  originalPrice?: number | string | null;
  stockQuantity?: number | null;
  sku?: string | null;
  variantImage?: string | null;
  isActive?: boolean | null;
  options?: ProductDetailVariantOption[];
}

export interface ProductShippingDetail {
  shippingId?: string;
  packageLength?: number | string | null;
  packageWidth?: number | string | null;
  packageHeight?: number | string | null;
  packageWeight?: number | string | null;
}

export interface ShippingProviderDetail {
  providerId?: string;
  providerName?: string | null;
  serviceType?: string | null;
  isEnabled?: boolean | null;
}

export interface ProductDetailResponse {
  productId: string;
  shopId?: string | null;
  userId?: string | null;
  category?: CategoryOption | null;
  brand?: BrandOption | null;
  productName?: string | null;
  description?: string | null;
  gtin?: string | null;
  originCountry?: string | null;
  warrantyType?: string | null;
  warrantyPeriod?: string | null;
  manufacturingDate?: string | null;
  status?: string | null;
  isPreorder?: boolean | null;
  preorderDays?: number | null;
  ratingCount?: number | null;
  ratingAverage?: number | string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  attributes?: ProductDetailAttribute[];
  classifications?: ProductDetailClassification[];
  images?: ProductDetailImage[];
  variants?: ProductDetailVariant[];
  shipping?: ProductShippingDetail | null;
  shippingProviders?: ShippingProviderDetail[];
}
