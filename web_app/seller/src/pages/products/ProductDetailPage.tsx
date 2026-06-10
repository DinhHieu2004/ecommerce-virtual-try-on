import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getProductById } from "../../features/products/api";
import type { ProductDetailResponse } from "../../features/products/types";
import "./ProductDetailPage.css";

export function ProductDetailPage() {
  const navigate = useNavigate();
  const { productId } = useParams();
  const [product, setProduct] = useState<ProductDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) {
      setLoading(false);
      setError("Khong tim thay productId.");
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    getProductById(productId)
      .then((response) => {
        if (active) {
          setProduct(response);
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Khong the tai chi tiet san pham.");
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
  }, [productId]);

  const variantSummary = useMemo(() => {
    if (!product?.variants?.length) {
      return "Chua co variant";
    }

    return `${product.variants.length} variants`;
  }, [product]);

  if (loading) {
    return <div className="detail-state surface-card">Dang tai chi tiet san pham...</div>;
  }

  if (error || !product) {
    return <div className="detail-state error surface-card">{error || "Khong co du lieu san pham."}</div>;
  }

  return (
    <div className="product-detail-page">
      <header className="detail-hero surface-card">
        <div>
          <p className="page-kicker">Product Detail</p>
          <h1>{product.productName || "Khong co ten san pham"}</h1>
          <p className="page-description">
            Trang chi tiet hien thi toan bo du lieu san pham, bao gom anh, attribute, classification,
            variants va shipping.
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="secondary-action" onClick={() => navigate("/products")}>
            Quay lai
          </button>
          <button type="button" className="primary-action" onClick={() => navigate(`/products/${product.productId}/edit`)}>
            Chinh sua
          </button>
        </div>
      </header>

      <div className="detail-grid">
        <section className="detail-main">
          <div className="surface-card detail-card">
            <div className="card-heading">
              <div>
                <p className="panel-kicker">Thong tin co ban</p>
                <h2>Product overview</h2>
              </div>
              <span className="panel-badge">{product.status || "unknown"}</span>
            </div>

            <div className="detail-meta-grid">
              <div><span>Shop</span><strong>{product.shopId || "--"}</strong></div>
              <div><span>Brand</span><strong>{product.brand?.brandName || "--"}</strong></div>
              <div><span>Category</span><strong>{product.category?.categoryPath || product.category?.categoryName || "--"}</strong></div>
              <div><span>Preorder</span><strong>{product.isPreorder ? "Yes" : "No"}</strong></div>
              <div><span>Preorder days</span><strong>{product.preorderDays ?? "--"}</strong></div>
              <div><span>Ratings</span><strong>{toFixedRating(product.ratingAverage)} ({product.ratingCount ?? 0})</strong></div>
            </div>

            <div className="detail-description">
              <span>Mieu ta</span>
              <p>{product.description || "Khong co mo ta."}</p>
            </div>
          </div>

          <div className="surface-card detail-card">
            <div className="card-heading">
              <div>
                <p className="panel-kicker">Anh san pham</p>
                <h2>Gallery</h2>
              </div>
              <span className="panel-badge">{product.images?.length || 0} images</span>
            </div>

            <div className="gallery-grid">
              {(product.images?.length ? product.images : product.variants?.map((variant) => ({
                imageUrl: variant.variantImage,
              })) || [])
                .filter((item) => item.imageUrl)
                .map((item, index) => (
                  <figure key={`${item.imageUrl}-${index}`} className="gallery-card">
                    <img src={item.imageUrl || ""} alt={product.productName || "product"} />
                  </figure>
                ))}
            </div>
          </div>

          <div className="surface-card detail-card">
            <div className="card-heading">
              <div>
                <p className="panel-kicker">Thuoc tinh</p>
                <h2>Attributes</h2>
              </div>
              <span className="panel-badge">{product.attributes?.length || 0}</span>
            </div>
            <div className="pill-list">
              {product.attributes?.length ? (
                product.attributes.map((attribute, index) => (
                  <span key={`${attribute.attributeName}-${index}`} className="pill">
                    {attribute.attributeName}: {attribute.attributeValue}
                  </span>
                ))
              ) : (
                <p className="empty-hint">Chua co thuoc tinh.</p>
              )}
            </div>
          </div>

          <div className="surface-card detail-card">
            <div className="card-heading">
              <div>
                <p className="panel-kicker">Classifications</p>
                <h2>Variations</h2>
              </div>
              <span className="panel-badge">{variantSummary}</span>
            </div>

            <div className="stack">
              {product.classifications?.length ? (
                product.classifications.map((classification, index) => (
                  <div key={`${classification.classificationName}-${index}`} className="classification-view">
                    <strong>
                      {classification.classificationName} {classification.classificationLevel || ""}
                    </strong>
                    <div className="pill-list">
                      {classification.options?.map((option, optionIndex) => (
                        <span key={`${option.optionName}-${optionIndex}`} className="pill">
                          {option.optionName}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <p className="empty-hint">Chua co classification.</p>
              )}
            </div>
          </div>

          <div className="surface-card detail-card">
            <div className="card-heading">
              <div>
                <p className="panel-kicker">Variants</p>
                <h2>Generated variants</h2>
              </div>
              <span className="panel-badge">{product.variants?.length || 0}</span>
            </div>

            <div className="variant-detail-list">
              {product.variants?.length ? (
                product.variants.map((variant, index) => (
                  <article key={`${variant.sku}-${index}`} className="variant-detail-card">
                    <div className="variant-detail-head">
                      <strong>{variant.sku || variant.variantId || "Unknown SKU"}</strong>
                      <span>{formatMoney(variant.price)}</span>
                    </div>
                    <div className="detail-meta-grid compact">
                      <div><span>Stock</span><strong>{variant.stockQuantity ?? 0}</strong></div>
                      <div><span>Active</span><strong>{variant.isActive === false ? "No" : "Yes"}</strong></div>
                    </div>
                    <div className="pill-list">
                      {variant.options?.map((entry, entryIndex) => (
                        <span key={`${entry.option?.optionName}-${entryIndex}`} className="pill">
                          {entry.option?.optionName || "--"}
                        </span>
                      ))}
                    </div>
                  </article>
                ))
              ) : (
                <p className="empty-hint">Chua co variant.</p>
              )}
            </div>
          </div>

          <div className="surface-card detail-card">
            <div className="card-heading">
              <div>
                <p className="panel-kicker">Shipping</p>
                <h2>Package & providers</h2>
              </div>
              <span className="panel-badge">{product.shippingProviders?.length || 0} providers</span>
            </div>

            <div className="detail-meta-grid">
              <div><span>Length</span><strong>{product.shipping?.packageLength ?? "--"}</strong></div>
              <div><span>Width</span><strong>{product.shipping?.packageWidth ?? "--"}</strong></div>
              <div><span>Height</span><strong>{product.shipping?.packageHeight ?? "--"}</strong></div>
              <div><span>Weight</span><strong>{product.shipping?.packageWeight ?? "--"}</strong></div>
            </div>

            <div className="pill-list">
              {product.shippingProviders?.length ? (
                product.shippingProviders.map((provider, index) => (
                  <span key={`${provider.providerId}-${index}`} className="pill">
                    {provider.providerName}
                  </span>
                ))
              ) : (
                <p className="empty-hint">Chua gan shipping provider.</p>
              )}
            </div>
          </div>
        </section>

        <aside className="detail-side">
          <div className="surface-card side-card">
            <p className="panel-kicker">Quick info</p>
            <h2>{product.productId}</h2>
            <div className="detail-meta-grid compact">
              <div><span>Created</span><strong>{formatDate(product.createdAt)}</strong></div>
              <div><span>Updated</span><strong>{formatDate(product.updatedAt)}</strong></div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function formatMoney(value?: number | string | null) {
  const numeric = typeof value === "string" ? Number(value) : value;
  if (numeric == null || Number.isNaN(numeric)) {
    return "--";
  }

  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(numeric);
}

function formatDate(value?: string | null) {
  if (!value) return "--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function toFixedRating(value?: number | string | null) {
  const numeric = typeof value === "string" ? Number(value) : value ?? 0;
  return Number.isFinite(numeric) ? numeric.toFixed(1) : "0.0";
}
