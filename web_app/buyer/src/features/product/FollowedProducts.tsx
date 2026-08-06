import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, LogIn, Store } from "lucide-react";
import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type { Product } from "../flash-sale/types";
import { ProductCard } from "./ProductCard";

const PAGE_SIZE = 8;

type FollowedProduct = Product & {
  name?: string;
};

type PageResponse<T> = {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalElements: number;
  data: T[];
};

type FollowedProductsResult = PageResponse<FollowedProduct> | FollowedProduct[];

const hasAuthToken = () => {
  const authData = localStorage.getItem("authData");
  if (!authData) return false;

  try {
    return Boolean(JSON.parse(authData)?.token);
  } catch {
    return false;
  }
};

export const FollowedProducts = () => {
  const { t } = useTranslation();
  const [products, setProducts] = useState<FollowedProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [authenticated, setAuthenticated] = useState(() => hasAuthToken());
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const loadFollowedProducts = async () => {
      const loggedIn = hasAuthToken();
      setAuthenticated(loggedIn);
      setError(false);

      if (!loggedIn) {
        setProducts([]);
        setTotalElements(0);
        setTotalPages(0);
        return;
      }

      try {
        setLoading(true);
        const response = await httpClient.get<{ result: FollowedProductsResult }>(
          API.SEARCH.FOLLOWED_PRODUCTS,
          { params: { page, size: PAGE_SIZE } },
        );
        const result = response.data.result;

        if (Array.isArray(result)) {
          const start = (page - 1) * PAGE_SIZE;
          setProducts(result.slice(start, start + PAGE_SIZE));
          setTotalElements(result.length);
          setTotalPages(Math.ceil(result.length / PAGE_SIZE));
          return;
        }

        setProducts(result?.data ?? []);
        setTotalElements(result?.totalElements ?? 0);
        setTotalPages(result?.totalPages ?? 0);
      } catch (error) {
        console.error("Failed to load followed products", error);
        setError(true);
        setProducts([]);
        setTotalElements(0);
        setTotalPages(0);
      } finally {
        setLoading(false);
      }
    };

    void loadFollowedProducts();
  }, [page]);

  return (
    <section className="py-6">
      <h2 className="text-xl font-serif font-semibold text-[var(--text)] mb-5 tracking-tight border-b border-[var(--border)] pb-2 flex justify-between items-baseline">
        <span>{t("products.followed")}</span>
        <span className="text-[10px] uppercase font-sans tracking-widest text-[var(--text-muted)] font-medium">
          {t("products.followedMeta")} {totalElements > 0 ? `(${totalElements})` : ""}
        </span>
      </h2>

      {loading && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="flex flex-col gap-2 bg-[var(--surface)] border border-[var(--border)] rounded-[6px] overflow-hidden animate-pulse">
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

      {!loading && !authenticated && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-start gap-3">
            <LogIn size={18} className="mt-0.5 text-[var(--accent)]" />
            <div>
              <h3 className="text-sm font-semibold text-[var(--text)]">{t("products.followedLoginTitle")}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                Sau khi theo doi cua hang, san pham moi nhat cua cac shop do se hien tai day.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate("/auth")}
            className="inline-flex items-center justify-center rounded-[4px] bg-[var(--primary)] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[var(--primary-hover)]"
          >
            Dang nhap
          </button>
        </div>
      )}

      {!loading && authenticated && error && (
        <div className="rounded-[6px] border border-red-100 bg-red-50 p-4 text-xs text-red-700">
          Khong the tai san pham tu cac cua hang ban dang theo doi. Vui long thu lai sau.
        </div>
      )}

      {!loading && authenticated && !error && products.length === 0 && (
        <div className="flex items-start gap-3 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <Store size={18} className="mt-0.5 text-[var(--accent)]" />
          <div>
            <h3 className="text-sm font-semibold text-[var(--text)]">{t("products.followedEmptyTitle")}</h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              Hay theo doi mot cua hang dang co san pham, hoac chay reindex search neu san pham da co tu truoc.
            </p>
          </div>
        </div>
      )}

      {!loading && products.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {products.map((product) => (
            <ProductCard
              key={product.productId}
              productId={product.productId}
              title={product.productName || product.name || "San pham"}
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
      )}

      {totalPages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(current - 1, 1))}
            disabled={page <= 1 || loading}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] transition-colors hover:border-[var(--border-strong)] disabled:cursor-not-allowed disabled:opacity-45"
            aria-label={t("common.previous")}
          >
            <ChevronLeft size={16} />
          </button>
          <span className="min-w-[92px] text-center text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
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
        </div>
      )}
    </section>
  );
};
