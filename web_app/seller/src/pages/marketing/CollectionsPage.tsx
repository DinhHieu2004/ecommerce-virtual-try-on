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
      setError(loadError instanceof Error ? loadError.message : "Khong the tai bo suu tap.");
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
      setError(loadError instanceof Error ? loadError.message : "Khong the tai danh sach san pham.");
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

  const reset = () => {
    setSelected(null);
    setForm(DEFAULT_FORM);
    setProductId("");
    setProductOrder("100");
  };

  const edit = (collection: Collection) => {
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

  const uploadImage = async (file?: File | null) => {
    if (!file) return;
    try {
      setUploadingImage(true);
      setError(null);
      const imageUrl = await uploadCollectionImage(file);
      setForm((current) => ({ ...current, imageUrl }));
      setMessage("Da upload anh bo suu tap.");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Khong the upload anh bo suu tap.");
    } finally {
      setUploadingImage(false);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setError("Vui long nhap ten bo suu tap.");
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
        await updateCollection(selected.collectionId, payload);
        setMessage("Da cap nhat bo suu tap.");
      } else {
        await createCollection(payload);
        setMessage("Da tao bo suu tap.");
      }
      await load();
      reset();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Khong the luu bo suu tap.");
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
    setMessage("Da them san pham.");
    await load();
  };

  const removeProduct = async (targetProductId: string) => {
    if (!selected) return;
    await removeCollectionProduct(selected.collectionId, targetProductId);
    setMessage("Da xoa san pham.");
    await load();
  };

  const remove = async (collection: Collection) => {
    if (!window.confirm("Xoa bo suu tap nay?")) return;
    await deleteCollection(collection.collectionId);
    if (selected?.collectionId === collection.collectionId) reset();
    setMessage("Da xoa bo suu tap.");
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
          <h1>{t("marketing.collections.title", { defaultValue: "Bo suu tap" })}</h1>
          <p>{t("marketing.collections.description", { defaultValue: "Tao cac nhom san pham noi bat hien thi tren trang shop." })}</p>
        </div>
        <div className="hero-badge">Shop ID: {shop.shopId}</div>
      </section>

      <nav className="marketing-nav">
        <NavLink className={({ isActive }) => `marketing-nav-link${isActive ? " active" : ""}`} to="/marketing/promotions">
          {t("marketing.navPromotion")}
        </NavLink>
        <NavLink className={({ isActive }) => `marketing-nav-link${isActive ? " active" : ""}`} to="/marketing/flash-sales">
          {t("marketing.navFlashSale")}
        </NavLink>
        <NavLink className={({ isActive }) => `marketing-nav-link${isActive ? " active" : ""}`} to="/marketing/collections">
          {t("marketing.navCollections", { defaultValue: "Bo suu tap" })}
        </NavLink>
      </nav>

      {error ? <div className="marketing-state">{error}</div> : null}
      {message ? <div className="marketing-state">{message}</div> : null}

      <div className="marketing-layout collection-manager-layout">
        <section className="marketing-panel collection-list-panel">
          <div className="marketing-panel-header">
            <div>
              <h2>Danh sach bo suu tap</h2>
              <p>{loading ? "Dang tai..." : `${collections.length} bo suu tap`}</p>
            </div>
            <button type="button" onClick={() => void load()}>Tai lai</button>
          </div>

          <button type="button" className="collection-create-button" onClick={reset}>Tao bo suu tap moi</button>

          <div className="collection-list">
            {collections.length === 0 ? <div className="marketing-empty">Chua co bo suu tap.</div> : null}
            {collections.map((collection) => (
              <button
                type="button"
                className={`collection-list-item${selected?.collectionId === collection.collectionId ? " active" : ""}`}
                key={collection.collectionId}
                onClick={() => edit(collection)}
              >
                {collection.imageUrl ? <img src={collection.imageUrl} alt={collection.title} /> : <span className="collection-list-thumb">BST</span>}
                <span className="collection-list-copy">
                  <strong>{collection.title}</strong>
                  <small>{collection.status} - {collection.items?.length ?? 0} san pham</small>
                </span>
                <span className="collection-list-order">#{collection.sortOrder ?? 100}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="marketing-panel collection-detail-panel">
          <div className="marketing-panel-header">
            <div>
              <h2>{selected ? "Chi tiet bo suu tap" : "Tao bo suu tap"}</h2>
              <p>{selected ? "Cap nhat thong tin va san pham trong bo suu tap." : "Tao nhom san pham hien thi tren trang shop."}</p>
            </div>
            {selected ? <button type="button" onClick={() => void remove(selected)}>Xoa</button> : null}
          </div>

          <div className="collection-detail-grid">
            <form className="marketing-form collection-form" onSubmit={submit}>
              <label>
                <span>Ten bo suu tap</span>
                <input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
              </label>
              <label>
                <span>Mo ta ngan</span>
                <input value={form.subtitle} onChange={(event) => setForm((current) => ({ ...current, subtitle: event.target.value }))} />
              </label>
              <label className="collection-field-full">
                <span>Mo ta</span>
                <textarea rows={3} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
              </label>
              <label>
                <span>Upload anh</span>
                <input type="file" accept="image/*" onChange={(event) => void uploadImage(event.target.files?.[0] ?? null)} />
              </label>
              <label>
                <span>Sort order</span>
                <input type="number" value={form.sortOrder} onChange={(event) => setForm((current) => ({ ...current, sortOrder: event.target.value }))} />
              </label>
              <label className="collection-field-full">
                <span>Image URL</span>
                <input value={form.imageUrl} onChange={(event) => setForm((current) => ({ ...current, imageUrl: event.target.value }))} />
              </label>
              <label className="collection-field-full">
                <span>Target URL</span>
                <input value={form.targetUrl} onChange={(event) => setForm((current) => ({ ...current, targetUrl: event.target.value }))} />
              </label>
              <button type="submit" disabled={uploadingImage}>
                {uploadingImage ? "Dang upload..." : selected ? "Luu thay doi" : "Tao bo suu tap"}
              </button>
            </form>

            <div className="collection-preview-panel">
              {form.imageUrl ? (
                <img src={form.imageUrl} alt="Collection preview" />
              ) : (
                <div className="collection-preview-empty">Chua co anh</div>
              )}
              <div>
                <strong>{form.title || "Ten bo suu tap"}</strong>
                <span>{form.subtitle || "Mo ta ngan"}</span>
              </div>
            </div>
          </div>

          {selected ? (
            <div className="collection-products">
              <div className="collection-products-head">
                <div>
                  <h3>San pham trong bo suu tap</h3>
                  <p>{selectedItems.length} san pham</p>
                </div>
                <div className="collection-add-product">
                  <input placeholder="San pham da chon" value={productId} readOnly />
                  <input type="number" value={productOrder} onChange={(event) => setProductOrder(event.target.value)} />
                  <button type="button" onClick={() => void addProduct()}>Them</button>
                </div>
              </div>
              <div className="collection-product-picker">
                <div className="picker-toolbar">
                  <input
                    className="picker-search"
                    placeholder="Tim san pham de them..."
                    value={productQuery}
                    onChange={(event) => setProductQuery(event.target.value)}
                  />
                  <button className="btn-secondary" type="button" onClick={() => void loadProductOptions()}>
                    Tai lai
                  </button>
                </div>
                {loadingProductOptions ? <div className="picker-state">Dang tai san pham...</div> : null}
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
              {loadingProducts ? <div className="marketing-state">Dang tai san pham...</div> : null}
              {selectedItems.length === 0 ? <div className="marketing-empty">Chua co san pham trong bo suu tap.</div> : null}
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
                        <small>{minPrice(product)} - {product?.variants?.length ?? 0} bien the - #{item.sortOrder}</small>
                      </div>
                      <button type="button" onClick={() => void removeProduct(item.productId)}>Xoa</button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
};
