import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type { Product } from "../flash-sale/types";
import { ProductCard } from "./ProductCard";

export const FollowedProducts = () => {
  const { t } = useTranslation();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const loadFollowedProducts = async () => {
      try {
        setLoading(true);
        const response = await httpClient.get<{ result: Product[] }>(API.SEARCH.FOLLOWED_PRODUCTS);
        if (response.data.result) {
          setProducts(response.data.result);
        }
      } catch (error) {
        console.error("Failed to load followed products", error);
      } finally {
        setLoading(false);
      }
    };

    void loadFollowedProducts();
  }, []);

  if (loading) {
    return (
      <div className="py-6 text-xs text-[var(--text-soft)] smooth-pulse">
        {t("products.loadingFollowed")}
      </div>
    );
  }

  if (products.length === 0) return null;

  return (
    <section className="py-6">
      <h2 className="text-xl font-serif font-semibold text-[var(--text)] mb-5 tracking-tight border-b border-[var(--border)] pb-2 flex justify-between items-baseline">
        <span>{t("products.followed")}</span>
        <span className="text-[10px] uppercase font-sans tracking-widest text-[var(--text-muted)] font-medium">{t("products.followedMeta")}</span>
      </h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {products.map((product) => (
          <ProductCard
            key={product.productId}
            productId={product.productId}
            title={product.productName}
            imageUrl={product.imageUrl}
            price={product.priceFrom}
            originalPrice={product.originalPriceFrom}
            ratingAverage={product.ratingAverage}
            ratingCount={product.ratingCount}
            promotionType={product.promotionType}
            onPromotion={product.onPromotion}
            onClick={() => navigate(`/product/${product.productId}`)}
          />
        ))}
      </div>
    </section>
  );
};
