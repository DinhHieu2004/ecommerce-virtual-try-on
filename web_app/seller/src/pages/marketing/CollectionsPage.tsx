import "./MarketingPage.css";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSellerPortal } from "../../context/SellerPortalContext";
import { getProduct, listProductsByShop, type ProductDetail } from "../../features/marketing/api/products";
import {
  addCollectionProduct,
  createCollection,
  deleteCollection,
  listCollections,
  removeCollectionProduct,
  updateCollection,
  uploadCollectionImage,
  type Collection,
  type CollectionPayload,
} from "../../features/marketing/api/collections";

type FormState = {
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  targetUrl: string;
  sortOrder: string;
};

const DEFAULT_FORM: FormState = {
  title: "",
  subtitle: "",
  description: "",
  imageUrl: "",
  targetUrl: "",
  sortOrder: "100",
};

export const CollectionsPage = () => {
  const { t } = useTranslation();
  const { shop } = useSellerPortal();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [selected, setSelected] = useState<Collection | null>(null);
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [productId, setProductId] = useState("");
  const [productOrder, setProductOrder] = useState("100");
  const [loading, setLoading] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loadingProductOptions, setLoadingProductOptions] = useState(false);
  const [productDetails, setProductDetails] = useState<Record<string, ProductDetail>>({});
  const [productOptions, setProductOptions] = useState<Array<{ productId: string; productName: string; imageUrl?: string | null; priceFrom?: number | null }>>([]);
  const [productQuery, setProductQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!shop?.shopId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await listCollections(shop.shopId);
      setCollections(data);
      if (selected) {
        setSelected(data.find((item) => item.collectionId === selected.collectionId) ?? null);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t("marketing.collections.loadError"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop?.shopId]);

  const loadProductOptions = async () => {
    if (!shop?.shopId) return;
    try {
      setLoadingProductOptions(true);
      const data = await listProductsByShop(shop.shopId, { page: 1, size: 80 });
      setProductOptions(data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t("marketing.collections.productsLoadError"));
    } finally {
      setLoadingProductOptions(false);
    }
  };

  useEffect(() => {
    void loadProductOptions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop?.shopId]);

  const selectedItems = useMemo(() => selected?.items ?? [], [selected]);

  useEffect(() => {
    let active = true;
    const productIds = Array.from(new Set(selectedItems.map((item) => item.productId).filter(Boolean)));
    if (productIds.length === 0) {
      setProductDetails({});
      return;
    }

    setLoadingProducts(true);
    Promise.allSettled(productIds.map((id) => getProduct(id)))
      .then((results) => {
        if (!active) return;
        const next: Record<string, ProductDetail> = {};
        results.forEach((result) => {
          if (result.status === "fulfilled") {
            next[result.value.productId] = result.value;
          }
        });
        setProductDetails(next);
      })
      .finally(() => {
        if (active) setLoadingProducts(false);
      });

    return () => {
      active = false;
    };
  }, [selectedItems]);

  if (!shop?.shopId) {
    return <div className="marketing-page-shell"><div className="marketing-state">{t("app.bootstrapChecking")}</div></div>;
  }

  const openCreate = () => {
    setSelected(null);
    setForm(DEFAULT_FORM);
    setProductId("");
    setProductOrder("100");
    setFormOpen(true);
  };

  const selectCollection = (collection: Collection) => {
    setSelected(collection);
    setForm({
      title: collection.title,
      subtitle: collection.subtitle || "",
      description: collection.description || "",
      imageUrl: collection.imageUrl || "",
      targetUrl: collection.targetUrl || "",
      sortOrder: String(collection.sortOrder ?? 100),
    });
  };

  const openEdit = (collection: Collection) => {
    selectCollection(collection);
    setFormOpen(true);
  };

  const uploadImage = async (file?: File | null) => {
    if (!file) return;
    try {
      setUploadingImage(true);
      setError(null);
      const imageUrl = await uploadCollectionImage(file);
      setForm((current) => ({ ...current, imageUrl }));
      setMessage(t("marketing.collections.uploaded"));
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : t("marketing.collections.uploadError"));
    } finally {
      setUploadingImage(false);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setError(t("marketing.collections.titleRequired"));
      return;
    }

    const payload: CollectionPayload = {
      title: form.title.trim(),
      subtitle: form.subtitle || null,
      description: form.description || null,
      imageUrl: form.imageUrl || null,
      targetUrl: form.targetUrl || null,
      placement: "SHOP_FEATURED",
      status: "ACTIVE",
      sortOrder: Number(form.sortOrder || 100),
      shopId: shop.shopId,
    };

    try {
      setError(null);
      if (selected) {
        const updated = await updateCollection(selected.collectionId, payload);
        setSelected(updated);
        setMessage(t("marketing.collections.updated"));
      } else {
        const created = await createCollection(payload);
        setSelected(created);
        setMessage(t("marketing.collections.created"));
      }
      await load();
      setFormOpen(false);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t("marketing.collections.saveError"));
    }
  };

  const addProduct = async () => {
    if (!selected || !productId.trim()) return;
    await addCollectionProduct(selected.collectionId, {
      productId: productId.trim(),
      shopId: shop.shopId,
      sortOrder: Number(productOrder || 100),
    });
    setProductId("");
    setMessage(t("marketing.collections.productAdded"));
    await load();
  };

  const removeProduct = async (targetProductId: string) => {
    if (!selected) return;
    await removeCollectionProduct(selected.collectionId, targetProductId);
    setMessage(t("marketing.collections.productRemoved"));
    await load();
  };

  const remove = async (collection: Collection) => {
    if (!window.confirm(t("marketing.collections.deleteConfirm"))) return;
    await deleteCollection(collection.collectionId);
    if (selected?.collectionId === collection.collectionId) {
      setSelected(null);
      setForm(DEFAULT_FORM);
      setProductId("");
      setProductOrder("100");
    }
    setMessage(t("marketing.collections.deleted"));
    await load();
  };

  const minPrice = (product?: ProductDetail) => {
    const prices = (product?.variants ?? []).map((variant) => Number(variant.price ?? 0)).filter((price) => price > 0);
    if (prices.length === 0) return "-";
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Math.min(...prices));
  };

  const productImage = (product?: ProductDetail) =>
    product?.images?.find((image) => image.imageUrl)?.imageUrl ||
    product?.variants?.find((variant) => variant.variantImage)?.variantImage ||
    "";

  const formatPrice = (value?: number | null) => {
    if (!value || value <= 0) return "-";
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value);
  };

  const filteredProductOptions = productOptions.filter((product) =>
    `${product.productName} ${product.productId}`.toLowerCase().includes(productQuery.trim().toLowerCase()),
  );

  return (
    <div className="marketing-page-shell">
      <section className="marketing-hero">
        <div>
          <p className="marketing-kicker">{t("marketing.kicker")}</p>
          <h1>{t("marketing.collections.title")}</h1>
          <p>{t("marketing.collections.descriptionText")}</p>
        </div>
        <div className="hero-badge">{t("common.shopId")} {shop.shopId}</div>
      </section>

      <nav className="marketing-nav">
        <NavLink className={({ isActive }) => `marketing-nav-link${isActive ? " active" : ""}`} to="/marketing/promotions">
          {t("marketing.navPromotion")}
        </NavLink>
        <NavLink className={({ isActive }) => `marketing-nav-link${isActive ? " active" : ""}`} to="/marketing/flash-sales">
          {t("marketing.navFlashSale")}
        </NavLink>
        <NavLink className={({ isActive }) => `marketing-nav-link${isActive ? " active" : ""}`} to="/marketing/collections">
          {t("marketing.navCollections")}
        </NavLink>
      </nav>

      {error ? <div className="marketing-state">{error}</div> : null}
      {message ? <div className="marketing-state">{message}</div> : null}

      <div className="marketing-layout collection-manager-layout">
        <section className="marketing-panel collection-list-panel">
          <div className="marketing-panel-header">
            <div>
              <h2>{t("marketing.collections.listTitle")}</h2>
              <p>{loading ? t("marketing.collections.loading") : t("marketing.collections.count", { count: collections.length })}</p>
            </div>
            <button type="button" onClick={() => void load()}>{t("marketing.collections.reload")}</button>
          </div>

          <button type="button" className="collection-create-button" onClick={openCreate}>{t("marketing.collections.create")}</button>

          <div className="collection-list">
            {collections.length === 0 ? <div className="marketing-empty">{t("marketing.collections.empty")}</div> : null}
            {collections.map((collection) => (
              <button
                type="button"
                className={`collection-list-item${selected?.collectionId === collection.collectionId ? " active" : ""}`}
                key={collection.collectionId}
                onClick={() => selectCollection(collection)}
              >
                {collection.imageUrl ? <img src={collection.imageUrl} alt={collection.title} /> : <span className="collection-list-thumb">{t("marketing.collections.fallbackThumb")}</span>}
                <span className="collection-list-copy">
                  <strong>{collection.title}</strong>
                  <small>{collection.status} - {t("marketing.collections.itemsCount", { count: collection.items?.length ?? 0 })}</small>
                </span>
                <span className="collection-list-order">#{collection.sortOrder ?? 100}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="marketing-panel collection-detail-panel">
          {selected ? (
            <div className="collection-showcase">
              <div className="collection-showcase-media">
                {selected.imageUrl ? <img src={selected.imageUrl} alt={selected.title} /> : <span>{t("marketing.collections.fallbackThumb")}</span>}
              </div>
              <div className="collection-showcase-copy">
                <span className="status-pill status-active">{selected.status}</span>
                <h2>{selected.title}</h2>
                <p>{selected.subtitle || selected.description || t("marketing.collections.noDescription")}</p>
                <small>{t("marketing.collections.orderAndCount", { order: selected.sortOrder ?? 100, count: selectedItems.length })}</small>
              </div>
              <div className="collection-showcase-actions">
                <button type="button" onClick={() => openEdit(selected)}>{t("marketing.collections.edit")}</button>
                <button type="button" onClick={() => void remove(selected)}>{t("marketing.collections.delete")}</button>
              </div>
            </div>
          ) : (
            <div className="marketing-empty">
              <h3>{t("marketing.collections.chooseTitle")}</h3>
              <p>{t("marketing.collections.chooseDescription")}</p>
            </div>
          )}

          {selected ? (
            <div className="collection-products">
              <div className="collection-products-head">
                <div>
                  <h3>{t("marketing.collections.productsTitle")}</h3>
                  <p>{t("marketing.collections.itemsCount", { count: selectedItems.length })}</p>
                </div>
                <div className="collection-add-product">
                  <input placeholder={t("marketing.collections.selectedProduct")} value={productId} readOnly />
                  <input type="number" value={productOrder} onChange={(event) => setProductOrder(event.target.value)} />
                  <button type="button" onClick={() => void addProduct()}>{t("marketing.collections.add")}</button>
                </div>
              </div>
              <div className="collection-product-picker">
                <div className="picker-toolbar">
                  <input
                    className="picker-search"
                    placeholder={t("marketing.collections.searchProducts")}
                    value={productQuery}
                    onChange={(event) => setProductQuery(event.target.value)}
                  />
                  <button className="btn-secondary" type="button" onClick={() => void loadProductOptions()}>
                    {t("marketing.collections.reload")}
                  </button>
                </div>
                {loadingProductOptions ? <div className="picker-state">{t("marketing.collections.loadingProducts")}</div> : null}
                <div className="collection-product-options">
                  {filteredProductOptions.slice(0, 12).map((product) => (
                    <button
                      type="button"
                      className={`collection-product-option${productId === product.productId ? " active" : ""}`}
                      key={product.productId}
                      onClick={() => setProductId(product.productId)}
                    >
                      <span className="collection-product-option-thumb">
                        {product.imageUrl ? <img src={product.imageUrl} alt={product.productName} /> : "IMG"}
                      </span>
                      <span>
                        <strong>{product.productName}</strong>
                        <small>{formatPrice(product.priceFrom)}</small>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              {loadingProducts ? <div className="marketing-state">{t("marketing.collections.loadingProducts")}</div> : null}
              {selectedItems.length === 0 ? <div className="marketing-empty">{t("marketing.collections.emptyProducts")}</div> : null}
              <div className="collection-product-list">
                {selectedItems.map((item) => {
                  const product = productDetails[item.productId];
                  const imageUrl = productImage(product);
                  return (
                    <div className="marketing-product-row" key={item.itemId}>
                      <div className="marketing-product-thumb">
                        {imageUrl ? <img src={imageUrl} alt={product?.productName || item.productId} /> : <span>IMG</span>}
                      </div>
                      <div>
                        <strong>{product?.productName || item.productId}</strong>
                        <small>{minPrice(product)} - {t("marketing.collections.variantsCount", { count: product?.variants?.length ?? 0 })} - #{item.sortOrder}</small>
                      </div>
                      <button type="button" onClick={() => void removeProduct(item.productId)}>{t("marketing.collections.delete")}</button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </section>
      </div>

      {formOpen ? (
        <div className="marketing-modal-backdrop" role="presentation" onMouseDown={() => setFormOpen(false)}>
          <div className="marketing-modal collection-form-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <div className="marketing-modal-header">
              <div>
                <h3>{selected ? t("marketing.collections.editTitle") : t("marketing.collections.createTitle")}</h3>
                <p>{selected ? t("marketing.collections.editDescription") : t("marketing.collections.createDescription")}</p>
              </div>
              <button type="button" className="btn-secondary" onClick={() => setFormOpen(false)}>{t("marketing.collections.close")}</button>
            </div>

            <div className="collection-detail-grid">
              <form className="marketing-form collection-form" onSubmit={submit}>
                <label>
                  <span>{t("marketing.collections.name")}</span>
                  <input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
                </label>
                <label>
                  <span>{t("marketing.collections.subtitle")}</span>
                  <input value={form.subtitle} onChange={(event) => setForm((current) => ({ ...current, subtitle: event.target.value }))} />
                </label>
                <label className="collection-field-full">
                  <span>{t("marketing.collections.description")}</span>
                  <textarea rows={3} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
                </label>
                <label>
                  <span>{t("marketing.collections.uploadImage")}</span>
                  <input type="file" accept="image/*" onChange={(event) => void uploadImage(event.target.files?.[0] ?? null)} />
                </label>
                <label>
                  <span>{t("marketing.collections.sortOrder")}</span>
                  <input type="number" value={form.sortOrder} onChange={(event) => setForm((current) => ({ ...current, sortOrder: event.target.value }))} />
                </label>
                <label className="collection-field-full">
                  <span>{t("marketing.collections.imageUrl")}</span>
                  <input value={form.imageUrl} onChange={(event) => setForm((current) => ({ ...current, imageUrl: event.target.value }))} />
                </label>
                <label className="collection-field-full">
                  <span>{t("marketing.collections.targetUrl")}</span>
                  <input value={form.targetUrl} onChange={(event) => setForm((current) => ({ ...current, targetUrl: event.target.value }))} />
                </label>
                <div className="marketing-modal-actions collection-field-full">
                  <button type="button" className="btn-secondary" onClick={() => setFormOpen(false)}>{t("marketing.collections.cancel")}</button>
                  <button type="submit" className="btn-primary" disabled={uploadingImage}>
                    {uploadingImage ? t("marketing.collections.uploading") : selected ? t("marketing.collections.saveChanges") : t("marketing.collections.create")}
                  </button>
                </div>
              </form>

              <div className="collection-preview-panel">
                {form.imageUrl ? (
                  <img src={form.imageUrl} alt={t("marketing.collections.previewAlt")} />
                ) : (
                  <div className="collection-preview-empty">{t("marketing.collections.noImage")}</div>
                )}
                <div>
                  <strong>{form.title || t("marketing.collections.namePlaceholder")}</strong>
                  <span>{form.subtitle || t("marketing.collections.subtitlePlaceholder")}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
