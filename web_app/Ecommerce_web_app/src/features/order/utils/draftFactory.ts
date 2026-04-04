import { fetchProductDetail } from "../../flash-sale/api/productApi";
import type { OrderDraft } from "../types";

export const createCartOrderDraft = async (
  items: Array<{
    productId: string;
    variantId: string;
    quantity: number;
    productName: string;
    imageUrl: string;
    price: number;
  }>
): Promise<OrderDraft> => {
  const draftItems = await Promise.all(
    items.map(async (item) => {
      const product = await fetchProductDetail(item.productId);
      const variant = product.variants.find((entry) => entry.variantId === item.variantId);

      return {
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
        productName: item.productName,
        imageUrl: item.imageUrl,
        price: item.price,
        skuCode: variant?.sku || item.variantId,
        shopId: product.shopId,
      };
    })
  );

  return {
    source: "cart",
    items: draftItems,
  };
};

export const createProductOrderDraft = (params: {
  productId: string;
  variantId: string;
  quantity: number;
  productName: string;
  imageUrl: string;
  price: number;
  skuCode: string;
  shopId: string;
}): OrderDraft => ({
  source: "product",
  items: [
    {
      productId: params.productId,
      variantId: params.variantId,
      quantity: params.quantity,
      productName: params.productName,
      imageUrl: params.imageUrl,
      price: params.price,
      skuCode: params.skuCode,
      shopId: params.shopId,
    },
  ],
});
