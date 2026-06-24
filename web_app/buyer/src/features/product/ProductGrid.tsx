import { useEffect, useState } from "react";
import { fetchProducts } from "../flash-sale/api/productApi";
import type { Product } from "../flash-sale/types/index";
import { ProductCard } from "./ProductCard";

interface ProductGridProps {
  onProductClick?: (productId: string) => void;
}

export const ProductGrid = ({ onProductClick }: ProductGridProps) => {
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
        setError(err instanceof Error ? err.message : "Failed to load products");
        console.error("Error loading products:", err);
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, []);

  return (
    <section className="py-6">
      <h2 className="text-sm font-semibold text-[var(--text)] mb-4 tracking-tight">Gợi ý cho bạn</h2>

      {error && (
        <div className="p-3 bg-red-50 text-red-700 border border-red-100 text-xs rounded-md mb-4">
          {error}
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="flex flex-col gap-2 bg-[var(--surface)] border border-[var(--border)] rounded-lg overflow-hidden animate-pulse">
              <div className="aspect-square bg-[var(--surface-2)]" />
              <div className="p-3.5 flex flex-col gap-2">
                <div className="h-3 bg-[var(--surface-2)] rounded w-full" />
                <div className="h-3 bg-[var(--surface-2)] rounded w-2/3" />
                <div className="h-4 bg-[var(--surface-2)] rounded w-1/2 mt-2" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((product) => (
            <ProductCard
              key={product.productId}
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
