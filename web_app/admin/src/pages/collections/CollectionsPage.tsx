import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  collectionApi,
  type CollectionProductDetail,
  type CollectionResponse,
  type CollectionUpsertRequest,
} from "../../features/promotions/api";
import { includesQuery, paginate } from "../../utils/table";

type CollectionForm = {
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  targetUrl: string;
  placement: CollectionUpsertRequest["placement"];
  status: NonNullable<CollectionUpsertRequest["status"]>;
  sortOrder: string;
};

const DEFAULT_FORM: CollectionForm = {
  title: "",
  subtitle: "",
  description: "",
  imageUrl: "",
  targetUrl: "",
  placement: "HOME_FEATURED",
  status: "DRAFT",
  sortOrder: "100",
};

const PAGE_SIZE = 8;

const statusTone = (status: CollectionResponse["status"]) => {
  if (status === "ACTIVE") return "active";
  if (status === "DISABLED") return "inactive";
  return "investigating";
};

export function CollectionsPage() {
  const [items, setItems] = useState<CollectionResponse[]>([]);
  const [selected, setSelected] = useState<CollectionResponse | null>(null);
  const [form, setForm] = useState<CollectionForm>(DEFAULT_FORM);
  const [productId, setProductId] = useState("");
  const [shopId, setShopId] = useState("");
  const [productOrder, setProductOrder] = useState("100");
  const [loading, setLoading] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loadingProductOptions, setLoadingProductOptions] = useState(false);
  const [productDetails, setProductDetails] = useState<Record<string, CollectionProductDetail>>({});
  const [productOptions, setProductOptions] = useState<CollectionProductDetail[]>([]);
  const [productQuery, setProductQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await collectionApi.list();
      setItems(data);
      if (selected) {
        setSelected(data.find((item) => item.collectionId === selected.collectionId) ?? null);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load collections.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadProductOptions = async () => {
    try {
      setLoadingProductOptions(true);
      const data = await collectionApi.listProducts(1, 80);
      setProductOptions(data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load products.");
    } finally {
      setLoadingProductOptions(false);
    }
  };

  useEffect(() => {
    void loadProductOptions();
  }, []);

  const filteredItems = useMemo(
    () =>
      items.filter((item) =>
        includesQuery(query, item.collectionId, item.title, item.subtitle, item.description, item.placement, item.status),
      ),
    [items, query],
  );
  const { currentPage, totalPages, pageItems } = useMemo(() => paginate(filteredItems, page, PAGE_SIZE), [filteredItems, page]);

  useEffect(() => {
    setPage(1);
  }, [query]);

  useEffect(() => {
    setPage(currentPage);
  }, [currentPage]);

  const selectedItems = useMemo(() => selected?.items ?? [], [selected]);

  useEffect(() => {
    let active = true;
    const productIds = Array.from(new Set(selectedItems.map((item) => item.productId).filter(Boolean)));
    if (productIds.length === 0) {
      setProductDetails({});
      return;
    }

    setLoadingProducts(true);
    Promise.allSettled(productIds.map((id) => collectionApi.getProduct(id)))
      .then((results) => {
        if (!active) return;
        const next: Record<string, CollectionProductDetail> = {};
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

  const startNew = () => {
    setSelected(null);
    setForm(DEFAULT_FORM);
    setProductId("");
    setShopId("");
    setProductOrder("100");
  };

  const edit = (item: CollectionResponse) => {
    setSelected(item);
    setForm({
      title: item.title,
      subtitle: item.subtitle || "",
      description: item.description || "",
      imageUrl: item.imageUrl || "",
      targetUrl: item.targetUrl || "",
      placement: item.placement,
      status: item.status,
      sortOrder: String(item.sortOrder ?? 100),
    });
  };

  const uploadImage = async (file?: File | null) => {
    if (!file) return;
    try {
      setUploadingImage(true);
      setError(null);
      const imageUrl = await collectionApi.uploadImage(file);
      setForm((current) => ({ ...current, imageUrl }));
      setMessage("Image uploaded.");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Unable to upload image.");
    } finally {
      setUploadingImage(false);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setError("Collection title is required.");
      return;
    }

    const payload: CollectionUpsertRequest = {
      title: form.title.trim(),
      subtitle: form.subtitle || null,
      description: form.description || null,
      imageUrl: form.imageUrl || null,
      targetUrl: form.targetUrl || null,
      placement: form.placement,
      status: form.status,
      sortOrder: Number(form.sortOrder || 100),
    };

    try {
      setSaving(true);
      setError(null);
      setMessage(null);
      if (selected) {
        await collectionApi.update(selected.collectionId, payload);
        setMessage("Collection updated.");
      } else {
        await collectionApi.create(payload);
        setMessage("Collection created.");
      }
      await load();
      startNew();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to save collection.");
    } finally {
      setSaving(false);
    }
  };

  const addProduct = async () => {
    if (!selected || !productId.trim()) return;
    await collectionApi.addProduct(selected.collectionId, {
      productId: productId.trim(),
      shopId: shopId.trim() || null,
      sortOrder: Number(productOrder || 100),
    });
    setMessage("Product added to collection.");
    setProductId("");
    setShopId("");
    await load();
  };

  const removeProduct = async (targetProductId: string) => {
    if (!selected) return;
    await collectionApi.removeProduct(selected.collectionId, targetProductId);
    setMessage("Product removed from collection.");
    await load();
  };

  const activate = async (item: CollectionResponse) => {
    await collectionApi.activate(item.collectionId);
    setMessage("Collection activated.");
    await load();
  };

  const deactivate = async (item: CollectionResponse) => {
    await collectionApi.deactivate(item.collectionId);
    setMessage("Collection disabled.");
    await load();
  };

  const remove = async (item: CollectionResponse) => {
    if (!window.confirm("Delete this collection?")) return;
    await collectionApi.delete(item.collectionId);
    if (selected?.collectionId === item.collectionId) startNew();
    setMessage("Collection deleted.");
    await load();
  };

  const minPrice = (product?: CollectionProductDetail) => {
    const prices = (product?.variants ?? []).map((variant) => Number(variant.price ?? 0)).filter((price) => price > 0);
    if (prices.length === 0) return "-";
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Math.min(...prices));
  };

  const productImage = (product?: CollectionProductDetail) =>
    product?.imageUrl ||
    product?.images?.find((image) => image.imageUrl)?.imageUrl ||
    product?.variants?.find((variant) => variant.variantImage)?.variantImage ||
    "";

  const formatPrice = (value?: number | null) => {
    if (!value || value <= 0) return "-";
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value);
  };

  const filteredProductOptions = productOptions.filter((product) =>
    `${product.productName ?? ""} ${product.productId}`.toLowerCase().includes(productQuery.trim().toLowerCase()),
  );

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">Marketing</p>
          <h1>Collections</h1>
          <p>Manage homepage and campaign collections, then attach product IDs to each collection.</p>
        </div>
      </div>

      <div className="admin-toolbar">
        <input
          className="admin-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search collections..."
        />
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {message ? <div className="admin-notice success">{message}</div> : null}

      <div className="admin-detail-grid admin-collection-layout">
        <div className="admin-card admin-detail-panel admin-collection-editor">
          <div className="admin-detail-head">
            <div>
              <h3 style={{ margin: 0 }}>{selected ? "Update collection" : "Create collection"}</h3>
              <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>HOME_FEATURED appears on buyer home.</p>
            </div>
            <button type="button" onClick={startNew}>Reset</button>
          </div>

          <form className="admin-detail-stack" onSubmit={submit}>
            <label>
              <span className="admin-detail-label">Title</span>
              <input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
            </label>
            <label>
              <span className="admin-detail-label">Subtitle</span>
              <input value={form.subtitle} onChange={(event) => setForm((current) => ({ ...current, subtitle: event.target.value }))} />
            </label>
            <label>
              <span className="admin-detail-label">Description</span>
              <textarea rows={4} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
            </label>
            <label>
              <span className="admin-detail-label">Upload image</span>
              <input type="file" accept="image/*" onChange={(event) => void uploadImage(event.target.files?.[0] ?? null)} />
            </label>
            <label>
              <span className="admin-detail-label">Image URL</span>
              <input value={form.imageUrl} onChange={(event) => setForm((current) => ({ ...current, imageUrl: event.target.value }))} />
            </label>
            {form.imageUrl ? (
              <div className="admin-image-preview">
                <img src={form.imageUrl} alt="Collection preview" />
              </div>
            ) : null}
            <label>
              <span className="admin-detail-label">Target URL</span>
              <input value={form.targetUrl} onChange={(event) => setForm((current) => ({ ...current, targetUrl: event.target.value }))} />
            </label>
            <label>
              <span className="admin-detail-label">Placement</span>
              <select value={form.placement} onChange={(event) => setForm((current) => ({ ...current, placement: event.target.value as CollectionForm["placement"] }))}>
                <option value="HOME_FEATURED">HOME_FEATURED</option>
                <option value="CAMPAIGN">CAMPAIGN</option>
                <option value="SHOP_FEATURED">SHOP_FEATURED</option>
              </select>
            </label>
            <label>
              <span className="admin-detail-label">Status</span>
              <select value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as CollectionForm["status"] }))}>
                <option value="DRAFT">DRAFT</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="DISABLED">DISABLED</option>
              </select>
            </label>
            <label>
              <span className="admin-detail-label">Sort order</span>
              <input type="number" value={form.sortOrder} onChange={(event) => setForm((current) => ({ ...current, sortOrder: event.target.value }))} />
            </label>
            <button type="submit" disabled={saving || uploadingImage}>
              {saving ? "Saving..." : uploadingImage ? "Uploading..." : selected ? "Update" : "Create"}
            </button>
          </form>

          {selected ? (
            <div className="admin-detail-stack admin-collection-products">
              <h3 style={{ margin: 0 }}>Collection products</h3>
              <div className="admin-collection-add-product">
                <label>
                  <span className="admin-detail-label">Selected product</span>
                  <input value={productId} readOnly />
                </label>
                <label>
                  <span className="admin-detail-label">Shop ID</span>
                  <input value={shopId} onChange={(event) => setShopId(event.target.value)} />
                </label>
                <label>
                  <span className="admin-detail-label">Sort order</span>
                  <input type="number" value={productOrder} onChange={(event) => setProductOrder(event.target.value)} />
                </label>
                <button type="button" onClick={() => void addProduct()}>Add product</button>
              </div>

              <div className="admin-collection-product-picker">
                <div className="admin-toolbar" style={{ padding: 0, border: 0 }}>
                  <input
                    className="admin-search-input"
                    value={productQuery}
                    onChange={(event) => setProductQuery(event.target.value)}
                    placeholder="Search products to add..."
                  />
                  <button type="button" onClick={() => void loadProductOptions()}>Refresh products</button>
                </div>
                {loadingProductOptions ? <div className="admin-empty">Loading products...</div> : null}
                <div className="admin-collection-product-options">
                  {filteredProductOptions.slice(0, 12).map((product) => {
                    const imageUrl = productImage(product);
                    return (
                      <button
                        type="button"
                        className={`admin-collection-product-option${productId === product.productId ? " active" : ""}`}
                        key={product.productId}
                        onClick={() => {
                          setProductId(product.productId);
                          setShopId(product.shopId || "");
                        }}
                      >
                        <span className="admin-media-thumb">
                          {imageUrl ? <img src={imageUrl} alt={product.productName || product.productId} /> : "IMG"}
                        </span>
                        <span>
                          <strong>{product.productName || product.productId}</strong>
                          <small>{formatPrice(product.priceFrom)}</small>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {loadingProducts ? <div className="admin-empty">Loading products...</div> : null}
              {selectedItems.length === 0 ? <div className="admin-empty">No products in this collection.</div> : null}
              <div className="admin-table-shell">
                <table className="admin-table admin-table-compact">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Price</th>
                      <th>Variants</th>
                      <th>Shop ID</th>
                      <th>Order</th>
                      <th className="admin-table-actions">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedItems.map((item) => {
                      const product = productDetails[item.productId];
                      const imageUrl = productImage(product);
                      return (
                        <tr key={item.itemId}>
                          <td>
                            <div className="admin-table-user">
                              <div className="admin-media-thumb">
                                {imageUrl ? <img src={imageUrl} alt={product?.productName || item.productId} /> : "IMG"}
                              </div>
                              <div>
                                <strong>{product?.productName || item.productId}</strong>
                                <span>{item.productId}</span>
                              </div>
                            </div>
                          </td>
                          <td>{minPrice(product)}</td>
                          <td>{product?.variants?.length ?? 0}</td>
                          <td>{item.shopId || "-"}</td>
                          <td>{item.sortOrder}</td>
                          <td className="admin-table-actions">
                            <button type="button" onClick={() => void removeProduct(item.productId)}>Remove</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </div>

        <div className="admin-card admin-detail-panel admin-collection-list-panel">
          <div className="admin-detail-head">
            <div>
              <h3 style={{ margin: 0 }}>Collection list</h3>
              <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>Active HOME_FEATURED collections appear on buyer home.</p>
            </div>
            <button type="button" onClick={() => void load()}>Refresh</button>
          </div>

          {loading ? (
            <div className="admin-empty">Loading collections...</div>
          ) : filteredItems.length === 0 ? (
            <div className="admin-empty">No collections yet.</div>
          ) : (
            <>
              <div className="admin-table-shell">
                <table className="admin-table admin-table-compact">
                  <thead>
                    <tr>
                      <th>Collection</th>
                      <th>Placement</th>
                      <th>Status</th>
                      <th>Products</th>
                      <th className="admin-table-actions">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageItems.map((item) => (
                      <tr key={item.collectionId}>
                        <td>
                          <div className="admin-table-user">
                            <div className="admin-user-avatar">C</div>
                            <div>
                              <strong>{item.title}</strong>
                              <span>{item.collectionId}</span>
                            </div>
                          </div>
                        </td>
                        <td>{item.placement}</td>
                        <td><span className={`admin-status ${statusTone(item.status)}`}>{item.status}</span></td>
                        <td>{item.items?.length ?? 0}</td>
                        <td className="admin-table-actions">
                          <button type="button" onClick={() => edit(item)}>Edit</button>
                          <button type="button" onClick={() => void activate(item)}>Activate</button>
                          <button type="button" onClick={() => void deactivate(item)}>Pause</button>
                          <button type="button" onClick={() => void remove(item)}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="admin-pagination">
                <span>Page {currentPage} / {totalPages} - {filteredItems.length} collection(s)</span>
                <div className="admin-pagination-actions">
                  <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={currentPage <= 1}>Previous</button>
                  <button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={currentPage >= totalPages}>Next</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
