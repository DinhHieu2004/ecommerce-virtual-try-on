import { useEffect, useState } from "react";
import { fetchProducts } from "../flash-sale/api/productApi";
import type { Product } from "../flash-sale/types/index";
import { ProductCard } from "./ProductCard";
import "./ProductGrid.css";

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
    <section className="product-grid-section">
      <h2 className="product-grid-title">Gợi ý cho bạn</h2>

      {error && <div className="product-grid-error">{error}</div>}

      {loading && (
        <div className="product-grid">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="product-skeleton">
              <div className="product-skeleton-image" />
              <div className="product-skeleton-content">
                <div className="product-skeleton-text" />
                <div className="product-skeleton-text-sm" style={{ width: "60%" }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && (
        <div className="product-grid">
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
