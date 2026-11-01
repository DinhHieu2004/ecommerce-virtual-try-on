import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { fetchProducts } from "../flash-sale/api/productApi";
import type { Product } from "../flash-sale/types/index";
import { ProductCard } from "./ProductCard";

const PAGE_SIZE = 8;

interface ProductGridProps {
  onProductClick?: (productId: string) => void;
}

export const ProductGrid = ({ onProductClick }: ProductGridProps) => {
  const { t } = useTranslation();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadProducts = async () => {
      try {
        setLoading(true);
        setError(null);
        const result = await fetchProducts(page, PAGE_SIZE);

        if (cancelled) return;

        setProducts(result.data);
        setTotalPages(result.totalPages);
        setTotalElements(result.totalElements);
      } catch (err) {
        if (cancelled) return;

        setError(err instanceof Error ? err.message : t("products.loadError"));
        setProducts([]);
        setTotalPages(0);
        setTotalElements(0);
        console.error("Error loading products:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadProducts();

    return () => {
      cancelled = true;
    };
  }, [page, t]);

  useEffect(() => {
    if (totalPages > 0 && page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  return (
    <section className="py-6">
      <h2 className="text-xl font-serif font-semibold text-[var(--text)] mb-5 tracking-tight border-b border-[var(--border)] pb-2 flex justify-between items-baseline">
        <span>{t("products.recommended")}</span>
        <span className="text-[10px] uppercase font-sans tracking-widest text-[var(--text-muted)] font-medium">
          {t("products.recommendedMeta")} {totalElements > 0 ? `(${totalElements})` : ""}
        </span>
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

      {totalPages > 1 && (
        <nav className="mt-5 flex items-center justify-center gap-3" aria-label={t("common.products")}>
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(current - 1, 1))}
            disabled={page <= 1 || loading}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] transition-colors hover:border-[var(--border-strong)] disabled:cursor-not-allowed disabled:opacity-45"
            aria-label={t("common.previous")}
          >
            <ChevronLeft size={16} />
          </button>
          <span className="min-w-[92px] text-center text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]" aria-live="polite">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((current) => Math.min(current + 1, totalPages))}
            disabled={page >= totalPages || loading}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] transition-colors hover:border-[var(--border-strong)] disabled:cursor-not-allowed disabled:opacity-45"
            aria-label={t("common.next")}
          >
            <ChevronRight size={16} />
          </button>
        </nav>
      )}
    </section>
  );
};
