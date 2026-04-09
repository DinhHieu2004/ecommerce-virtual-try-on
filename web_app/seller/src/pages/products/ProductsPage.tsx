import { useEffect, useMemo, useState } from "react";
import { useSellerPortal } from "../../context/SellerPortalContext";
import { getProductsByShopId } from "../../features/products/api";
import type { ProductSummary } from "../../features/products/types";

export const ProductsPage = () => {
  const { shop } = useSellerPortal();
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!shop?.shopId) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError(null);

    getProductsByShopId(shop.shopId)
      .then((response) => {
        if (!isMounted) {
          return;
        }

        setProducts(response.data ?? []);
        setTotalProducts(response.totalElements ?? 0);
      })
      .catch((loadError) => {
        if (!isMounted) {
          return;
        }

        setError(loadError instanceof Error ? loadError.message : "Khong the tai san pham.");
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [shop?.shopId]);

  const filteredProducts = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) {
      return products;
    }

    return products.filter((product) => product.productName.toLowerCase().includes(keyword));
  }, [products, search]);

  function formatPrice(value?: number | null) {
    if (value == null) {
      return "--";
    }

    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
      maximumFractionDigits: 0,
    }).format(value);
  }

  return (
    <div className="products-page">
      <div className="page-header">
        <div>
          <h1>San pham cua shop</h1>
          <p>Du lieu duoc tai theo `shopId` tu product-service.</p>
        </div>
        <button className="btn-primary" type="button">
          + Them san pham moi
        </button>
      </div>

      <div className="tabs-section">
        <div className="tab active">
          Tat ca
          <span className="tab-count">{totalProducts}</span>
        </div>
        <div className="tab static">Danh sach seller feed dau tien</div>
      </div>

      <div className="filter-section">
        <div className="filter-left">
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tim theo ten san pham"
            className="search-input"
          />
        </div>
        <div className="filter-right">
          <div className="summary-pill">Shop ID: {shop?.shopId}</div>
        </div>
      </div>

      {loading ? <div className="state-panel">Dang tai san pham...</div> : null}
      {error ? <div className="state-panel error">{error}</div> : null}

      {!loading && !error ? (
        <div className="product-grid">
          {filteredProducts.length > 0 ? (
            filteredProducts.map((product) => (
              <article className="product-card" key={product.productId}>
                <div className="product-cover">
                  {product.imageUrl ? (
                    <img src={product.imageUrl} alt={product.productName} />
                  ) : (
                    <div className="image-fallback">No image</div>
                  )}
                </div>

                <div className="product-body">
                  <div className="product-meta">
                    <span className="meta-chip">{product.productId.slice(0, 8)}</span>
                    {product.onPromotion ? <span className="meta-chip sale">On sale</span> : null}
                  </div>

                  <h3>{product.productName}</h3>

                  <div className="price-stack">
                    <strong>{formatPrice(product.priceFrom)}</strong>
                    {product.onPromotion && product.originalPriceFrom ? (
                      <span>{formatPrice(product.originalPriceFrom)}</span>
                    ) : null}
                  </div>

                  <div className="rating-row">
                    <span>{product.ratingAverage.toFixed(1)} / 5</span>
                    <span>{product.ratingCount} danh gia</span>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <div className="state-panel">Khong co san pham nao phu hop.</div>
          )}
        </div>
      ) : null}
    </div>
  );
};
