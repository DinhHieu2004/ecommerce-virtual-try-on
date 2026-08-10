import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { getProductById } from "../../features/products/api";
import type { ProductDetailResponse } from "../../features/products/types";
import "./ProductDetailPage.css";

export function ProductDetailPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { productId } = useParams();
  const [product, setProduct] = useState<ProductDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) {
      setLoading(false);
      setError(t("productDetail.missingId"));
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
          setError(loadError instanceof Error ? loadError.message : t("productDetail.loadError"));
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
  }, [productId, t]);

  const variantSummary = useMemo(() => {
    if (!product?.variants?.length) {
      return t("productDetail.noVariants");
    }

    return t("productDetail.variantCount", { count: product.variants.length });
  }, [product, t]);

  if (loading) {
    return <div className="detail-state surface-card">{t("productDetail.loading")}</div>;
  }

  if (error || !product) {
    return <div className="detail-state error surface-card">{error || t("productDetail.empty")}</div>;
  }

  return (
    <div className="product-detail-page">
      <header className="detail-hero surface-card">
        <div>
          <p className="page-kicker">{t("productDetail.kicker")}</p>
          <h1>{product.productName || t("productDetail.unnamed")}</h1>
          <p className="page-description">{t("productDetail.subtitle")}</p>
        </div>
        <div className="header-actions">
          <button type="button" className="secondary-action" onClick={() => navigate("/products")}>
            {t("common.previous")}
          </button>
          <button type="button" className="primary-action" onClick={() => navigate(`/products/${product.productId}/edit`)}>
            {t("productDetail.edit")}
          </button>
        </div>
      </header>

      <div className="detail-grid">
        <section className="detail-main">
          <div className="surface-card detail-card">
            <div className="card-heading">
              <div>
                <p className="panel-kicker">{t("productDetail.basicInfo")}</p>
                <h2>{t("productDetail.overview")}</h2>
              </div>
              <span className="panel-badge">{product.status || t("common.unknown")}</span>
            </div>

            <div className="detail-meta-grid">
              <div><span>{t("productForm.shop")}</span><strong>{product.shopId || "--"}</strong></div>
              <div><span>{t("productForm.brand")}</span><strong>{product.brand?.brandName || "--"}</strong></div>
              <div><span>{t("productForm.category")}</span><strong>{product.category?.categoryPath || product.category?.categoryName || "--"}</strong></div>
              <div><span>{t("productForm.preorder")}</span><strong>{product.isPreorder ? t("productDetail.yes") : t("productDetail.no")}</strong></div>
              <div><span>{t("productForm.preorderDays")}</span><strong>{product.preorderDays ?? "--"}</strong></div>
              <div><span>{t("productDetail.ratings")}</span><strong>{toFixedRating(product.ratingAverage)} ({product.ratingCount ?? 0})</strong></div>
            </div>

            <div className="detail-description">
              <span>{t("productForm.description")}</span>
              <p>{product.description || t("productForm.noDescription")}</p>
            </div>
          </div>

          <div className="surface-card detail-card">
            <div className="card-heading">
              <div>
                <p className="panel-kicker">{t("productForm.images")}</p>
                <h2>{t("productDetail.gallery")}</h2>
              </div>
              <span className="panel-badge">
                {t("productForm.imageCount", { count: product.images?.length || 0 })}
              </span>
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
                <p className="panel-kicker">{t("productForm.attributes")}</p>
                <h2>{t("productForm.attributes")}</h2>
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
                <p className="empty-hint">{t("productDetail.noAttributes")}</p>
              )}
            </div>
          </div>

          <div className="surface-card detail-card">
            <div className="card-heading">
              <div>
                <p className="panel-kicker">{t("productForm.classifications")}</p>
                <h2>{t("productDetail.variations")}</h2>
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
                <p className="empty-hint">{t("productDetail.noClassifications")}</p>
              )}
            </div>
          </div>

          <div className="surface-card detail-card">
            <div className="card-heading">
              <div>
                <p className="panel-kicker">{t("productForm.variants")}</p>
                <h2>{t("productDetail.generatedVariants")}</h2>
              </div>
              <span className="panel-badge">{product.variants?.length || 0}</span>
            </div>

            <div className="variant-detail-list">
              {product.variants?.length ? (
                product.variants.map((variant, index) => (
                  <article key={`${variant.sku}-${index}`} className="variant-detail-card">
                    <div className="variant-detail-head">
                      <strong>{variant.sku || variant.variantId || t("productForm.unknownSku")}</strong>
                      <span>{formatMoney(variant.price)}</span>
                    </div>
                    <div className="detail-meta-grid compact">
                      <div><span>{t("productForm.stock")}</span><strong>{variant.stockQuantity ?? 0}</strong></div>
                      <div><span>{t("productDetail.active")}</span><strong>{variant.isActive === false ? t("productDetail.no") : t("productDetail.yes")}</strong></div>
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
                <p className="empty-hint">{t("productDetail.noVariants")}</p>
              )}
            </div>
          </div>

          <div className="surface-card detail-card">
            <div className="card-heading">
              <div>
                <p className="panel-kicker">{t("productForm.shipping")}</p>
                <h2>{t("productDetail.packageProviders")}</h2>
              </div>
              <span className="panel-badge">
                {t("productForm.providerCount", { count: product.shippingProviders?.length || 0 })}
              </span>
            </div>

            <div className="detail-meta-grid">
              <div><span>{t("productForm.length")}</span><strong>{product.shipping?.packageLength ?? "--"}</strong></div>
              <div><span>{t("productForm.width")}</span><strong>{product.shipping?.packageWidth ?? "--"}</strong></div>
              <div><span>{t("productForm.height")}</span><strong>{product.shipping?.packageHeight ?? "--"}</strong></div>
              <div><span>{t("productForm.weight")}</span><strong>{product.shipping?.packageWeight ?? "--"}</strong></div>
            </div>

            <div className="pill-list">
              {product.shippingProviders?.length ? (
                product.shippingProviders.map((provider, index) => (
                  <span key={`${provider.providerId}-${index}`} className="pill">
                    {provider.providerName}
                  </span>
                ))
              ) : (
                <p className="empty-hint">{t("productDetail.noShippingProviders")}</p>
              )}
            </div>
          </div>
        </section>

        <aside className="detail-side">
          <div className="surface-card side-card">
            <p className="panel-kicker">{t("productDetail.quickInfo")}</p>
            <h2>{product.productId}</h2>
            <div className="detail-meta-grid compact">
              <div><span>{t("productDetail.created")}</span><strong>{formatDate(product.createdAt)}</strong></div>
              <div><span>{t("productDetail.updated")}</span><strong>{formatDate(product.updatedAt)}</strong></div>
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
