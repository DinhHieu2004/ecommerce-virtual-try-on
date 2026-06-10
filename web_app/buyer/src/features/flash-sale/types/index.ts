export interface Product {
  productId: string;
  productName: string;
  imageUrl: string;
  priceFrom: number | null;
  ratingCount?: number | null;
  ratingAverage?: number | null;
  originalPriceFrom?: number | null;
  onPromotion?: boolean | null;
  promotionType?: string | null;
  discountType?: string | null;
  discountValue?: number | null;
}

export interface PaginationResult {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalElements: number;
  data: Product[];
}

export interface ApiResponse<T> {
  code: number;
  result: T;
}

export interface Category {
  categoryId: string;
  categoryName: string;
  categoryPath: string;
  tryOnType?: string | null;
  level: number;
  parent: Category | null;
  children: Category[];
}

export interface Brand {
  brandId: string;
  brandName: string;
}

export interface Attribute {
  attributeId: string;
  attributeName: string;
  attributeValue: string;
  createdAt: string;
}

export interface ClassificationOption {
  optionId: string;
  optionName: string;
  optionImage: string | null;
  displayOrder: number;
}

export interface Classification {
  classificationId: string;
  classificationName: string;
  classificationLevel: string;
  options: ClassificationOption[];
}

export interface ProductImage {
  imageId: string;
  imageUrl: string;
  imageType: string;
  displayOrder: number;
  aspectRatio: string | null;
}

export interface VariantOption {
  variantOptionId: string;
  option: ClassificationOption;
}

export interface Variant {
  variantId: string;
  price: number;
  originalPrice?: number | null;
  promotionId?: string | null;
  promotionItemId?: string | null;
  promotionType?: string | null;
  discountType?: string | null;
  discountValue?: number | null;
  promotionStartTime?: string | null;
  promotionEndTime?: string | null;
  promotionStatus?: string | null;
  promotionStockLimit?: number | null;
  promotionAvailableStock?: number | null;
  promotionPerUserLimit?: number | null;
  onPromotion?: boolean | null;
  stockQuantity: number;
  sku: string;
  variantImage: string | null;
  isActive: boolean | null;
  options: VariantOption[];
  createdAt: string;
  updatedAt: string;
}

export interface Shipping {
  shippingId: string;
  packageLength: number;
  packageWidth: number;
  packageHeight: number;
  packageWeight: number;
  createdAt: string;
}

export interface ProductDetail {
  productId: string;
  shopId: string;
  userId: string;
  category: Category;
  brand: Brand;
  productName: string;
  description: string;
  gtin: string;
  originCountry: string;
  warrantyType: string;
  warrantyPeriod: string;
  manufacturingDate: string;
  status: string;
  isPreorder: boolean;
  preorderDays: number | null;
  createdAt: string;
  updatedAt: string;
  attributes: Attribute[];
  classifications: Classification[];
  images: ProductImage[];
  variants: Variant[];
  shipping: Shipping;
  shippingProviders: unknown | null;
  ratingCount?: number | null;
  ratingAverage?: number | null;
}

export interface CartItem {
  productId: string;
  optionIds: string[];  
  quantity: number;
}
