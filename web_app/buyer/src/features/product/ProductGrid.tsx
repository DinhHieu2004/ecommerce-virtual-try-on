import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { fetchProducts } from "../flash-sale/api/productApi";
import type { Product } from "../flash-sale/types/index";
import { ProductCard } from "./ProductCard";

interface ProductGridProps {
  onProductClick?: (productId: string) => void;
}

export const ProductGrid = ({ onProductClick }: ProductGridProps) => {
  const { t } = useTranslation();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadProducts = async () => {
      try {
        setLoading(true);
        setError(null);
        const result = await fetchProducts(1, 8);
        setProducts(result.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : t("products.loadError"));
        console.error("Error loading products:", err);
      } finally {
        setLoading(false);
      }
    };

    void loadProducts();
  }, [t]);

  return (
    <section className="py-6">
      <h2 className="text-xl font-serif font-semibold text-[var(--text)] mb-5 tracking-tight border-b border-[var(--border)] pb-2 flex justify-between items-baseline">
        <span>{t("products.recommended")}</span>
        <span className="text-[10px] uppercase font-sans tracking-widest text-[var(--text-muted)] font-medium">{t("products.recommendedMeta")}</span>
      </h2>

      {error && (
        <div className="p-3 bg-red-50 text-red-700 border border-red-100 text-xs rounded-[4px] mb-4">
          {error}
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="flex flex-col gap-2 bg-[var(--surface)] border border-[var(--border)] rounded-[6px] overflow-hidden animate-pulse">
              <div className="aspect-[3/4] bg-[var(--surface-2)]" />
              <div className="p-3 flex flex-col gap-2">
                <div className="h-3 bg-[var(--surface-2)] rounded w-full" />
                <div className="h-3 bg-[var(--surface-2)] rounded w-2/3" />
                <div className="h-4 bg-[var(--surface-2)] rounded w-1/2 mt-2" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && (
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
              onClick={() => onProductClick?.(product.productId)}
            />
          ))}
        </div>
      )}
    </section>
  );
};
