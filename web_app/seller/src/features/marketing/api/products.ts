import httpClient from "../../../configurations/httpClient";
import { API } from "../../../configurations/configuration";
import type { ProductVariantOption } from "../types/promotion";

type ProductSummary = {
  productId: string;
  productName: string;
  imageUrl?: string | null;
  priceFrom?: number | null;
};

export type ProductDetail = {
  productId: string;
  productName: string;
  images?: Array<{ imageUrl?: string | null }>;
  variants?: Array<{
    variantId: string;
    price: number;
    stockQuantity?: number;
    variantImage?: string | null;
    options?: Array<{
      option?: {
        optionName?: string | null;
      } | null;
    }>;
  }>;
};

function buildVariantName(variant: NonNullable<ProductDetail["variants"]>[number]) {
  const labels = (variant.options ?? [])
    .map((entry) => entry.option?.optionName?.trim())
    .filter((value): value is string => Boolean(value));

  return labels.length > 0 ? labels.join(" / ") : variant.variantId.slice(0, 8);
}

export async function getProduct(productId: string): Promise<ProductDetail> {
  const response = await httpClient.get(API.PRODUCT.DETAIL(productId));
  return response.data?.result;
}

export async function listProductsByShop(
  shopId: string,
  params: { page?: number; size?: number } = {},
): Promise<ProductSummary[]> {
  const response = await httpClient.get(API.PRODUCT.BY_SHOP(shopId), {
    params: { page: params.page ?? 1, size: params.size ?? 50 },
  });

  return response.data?.result?.data ?? [];
}

export async function listProductVariantsByShop(
  shopId: string,
  params: { page?: number; size?: number; q?: string } = {},
): Promise<ProductVariantOption[]> {
  const response = await httpClient.get(API.PRODUCT.BY_SHOP(shopId), {
    params: { page: params.page ?? 1, size: params.size ?? 50 },
  });

  const products = (response.data?.result?.data ?? []) as ProductSummary[];
  const keyword = params.q?.trim().toLowerCase();
  const filteredProducts = keyword
    ? products.filter((product) => product.productName.toLowerCase().includes(keyword))
    : products;

  const productDetails = await Promise.all(filteredProducts.map((product) => getProduct(product.productId)));

  return productDetails.flatMap((product) => {
    const fallbackImage = product.images?.[0]?.imageUrl ?? undefined;
    return (product.variants ?? []).map((variant) => ({
      productId: product.productId,
      productName: product.productName,
      variantId: variant.variantId,
      variantName: buildVariantName(variant),
      originalPrice: Number(variant.price ?? 0),
      stockQuantity: variant.stockQuantity,
      imageUrl: variant.variantImage ?? fallbackImage ?? undefined,
    }));
  });
}
