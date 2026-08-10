import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useSellerPortal } from "../../context/SellerPortalContext";
import { deleteProduct, getProductsByShopId } from "../../features/products/api";
import type { ProductSummary } from "../../features/products/types";
import "./ProductsPage.css";

type SortBy = "name" | "price" | "rating";

export const ProductsPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { shop } = useSellerPortal();
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortBy>("name");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    if (!shop?.shopId) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    getProductsByShopId(shop.shopId, page, pageSize)
      .then((response) => {
        if (active) {
          setProducts(response.data ?? []);
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : t("products.error"));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [page, pageSize, shop?.shopId, t]);

  const filteredAndSortedProducts = useMemo(() => {
    let result = [...products];

    const keyword = search.trim().toLowerCase();
    if (keyword) {
      result = result.filter((product) => product.productName.toLowerCase().includes(keyword));
    }

    if (sortBy === "price") {
      result.sort((a, b) => (a.priceFrom ?? 0) - (b.priceFrom ?? 0));
    } else if (sortBy === "rating") {
      result.sort((a, b) => b.ratingAverage - a.ratingAverage);
    } else {
      result.sort((a, b) => a.productName.localeCompare(b.productName));
    }

    return result;
  }, [products, search, sortBy]);

  useEffect(() => {
    setPage(1);
  }, [search, sortBy, pageSize]);

  const totalItems = filteredAndSortedProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const paginatedProducts = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredAndSortedProducts.slice(start, start + pageSize);
  }, [filteredAndSortedProducts, page, pageSize]);

  function formatPrice(value?: number | null) {
    if (value == null) {
      return t("common.notAvailable");
    }

    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
      maximumFractionDigits: 0,
    }).format(value);
  }

  async function handleDelete(productId: string) {
    if (!window.confirm(t("products.deleteConfirm"))) {
      return;
    }

    setDeletingId(productId);
    setError(null);

    try {
      await deleteProduct(productId);
      setProducts((current) => current.filter((product) => product.productId !== productId));
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : t("products.error"));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="products-page">
      <div className="page-header">
        <div>
          <h1>{t("products.page.title")}</h1>
          <p>{t("products.page.description")}</p>
        </div>

        <div className="page-header-meta">
          <div className="meta-count">
            {t("products.tabs.all")}: <strong>{filteredAndSortedProducts.length}</strong> /{" "}
            <strong>{products.length}</strong>
          </div>
          <div className="page-header-actions">
            <button className="action-btn primary" type="button" onClick={() => navigate("/products/new")}>
              {t("products.addNew")}
            </button>
          </div>
        </div>
      </div>

      <div className="filter-section">
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("products.search.placeholder")}
          className="search-input"
        />
        <select value={sortBy} onChange={(event) => setSortBy(event.target.value as SortBy)} className="sort-select">
          <option value="name">{t("products.sort")}</option>
          <option value="price">{t("products.price")}</option>
          <option value="rating">{t("products.rating")}</option>
        </select>
      </div>

      {loading ? (
        <div className="state-panel">{t("products.loading")}</div>
      ) : error ? (
        <div className="state-panel error">{error}</div>
      ) : (
        <>
          <div className="table-header">
            <span>
              {t("products.tabs.all")}: <strong>{filteredAndSortedProducts.length}</strong> /{" "}
              <strong>{products.length}</strong>
            </span>
            <div className="table-controls">
              <label className="page-size">
                <span className="visually-hidden">{t("common.pageSize")}</span>
                <select
                  value={pageSize}
                  onChange={(event) => setPageSize(Number(event.target.value))}
                  className="page-size-select"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </label>
            </div>
          </div>

          <div className="table-container">
            <table className="products-table" role="table">
              <thead>
                <tr>
                  <th role="columnheader">{t("products.page.title")}</th>
                  <th role="columnheader">{t("products.price")}</th>
                  <th role="columnheader">{t("products.rating")}</th>
                  <th role="columnheader">{t("common.status") || "Status"}</th>
                  <th role="columnheader">{t("common.actions") || t("common.edit") || "Actions"}</th>
                </tr>
              </thead>
              <tbody>
                {paginatedProducts.length > 0 ? (
                  paginatedProducts.map((product) => (
                    <tr key={product.productId}>
                      <td className="product-name-cell">
                        <div className="product-name-info">
                          {product.imageUrl && (
                            <img src={product.imageUrl} alt={product.productName} className="table-thumb" />
                          )}
                          <div>
                            <strong>{product.productName}</strong>
                            <div className="product-id">{product.productId}</div>
                          </div>
                        </div>
                      </td>
                      <td>{formatPrice(product.priceFrom)}</td>
                      <td>
                        <div className="rating-cell">
                          ★ {product.ratingAverage.toFixed(1)} ({product.ratingCount})
                        </div>
                      </td>
                      <td>
                        {product.onPromotion ? (
                          <span className="status-badge on-sale">{t("products.onPromotion")}</span>
                        ) : (
                          <span className="status-badge active">{t("products.inStock")}</span>
                        )}
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            className="action-btn"
                      aria-label={t("common.view")}
                      title={t("common.view")}
                            onClick={() => navigate(`/products/${product.productId}`)}
                          >
                            👁
                          </button>
                          <button
                            className="action-btn"
                            aria-label={t("common.edit") || "Edit"}
                            title={t("common.edit") || "Edit"}
                            onClick={() => navigate(`/products/${product.productId}/edit`)}
                          >
                            ✏️
                          </button>
                          <button
                            className="action-btn danger"
                            aria-label={t("common.delete") || "Delete"}
                            title={t("common.delete") || "Delete"}
                            disabled={deletingId === product.productId}
                            onClick={() => void handleDelete(product.productId)}
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="empty-state">
                      {t("products.empty")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="pagination-footer">
            <div className="pagination-info">
              {totalItems === 0
                ? t("products.empty")
                : `${(page - 1) * pageSize + 1} - ${Math.min(page * pageSize, totalItems)} / ${totalItems}`}
            </div>

            <div className="pagination-controls">
              <button
                className="action-btn"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
                aria-label={t("common.previous")}
              >
                ◀
              </button>

              <span className="page-indicator">
                {page} / {totalPages}
              </span>

              <button
                className="action-btn"
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                disabled={page >= totalPages}
                aria-label={t("common.next")}
              >
                ▶
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
