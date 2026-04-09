import { useEffect, useMemo, useState } from "react";
import {
  activateFlashSale,
  deactivateFlashSale,
  deleteFlashSale,
  listFlashSales,
} from "../api/promotions";
import { listProductVariantsByShop } from "../api/products";
import { FlashSaleFormModal } from "./FlashSaleFormModal";
import type { FlashSale, ProductVariantOption } from "../types/promotion";

type Props = {
  shopId: string;
};

function formatDate(value: string) {
  return new Date(value).toLocaleString("vi-VN");
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);
}

export const FlashSalesTab = ({ shopId }: Props) => {
  const [items, setItems] = useState<FlashSale[]>([]);
  const [variants, setVariants] = useState<ProductVariantOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const variantById = useMemo(
    () => new Map(variants.map((variant) => [variant.variantId, variant])),
    [variants],
  );

  const fetchFlashSales = async () => {
    setLoading(true);
    setError(null);

    try {
      const [flashSales, productVariants] = await Promise.all([
        listFlashSales(),
        listProductVariantsByShop(shopId, { page: 1, size: 50 }),
      ]);
      const ownVariantIds = new Set(productVariants.map((item) => item.variantId));
      setItems(flashSales.filter((item) => ownVariantIds.has(item.variantId)));
      setVariants(productVariants);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Khong the tai flash sale.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (shopId) {
      void fetchFlashSales();
    }
  }, [shopId]);

  const handleDelete = async (promotionId: string) => {
    if (!window.confirm("Ban co chac muon xoa flash sale nay?")) {
      return;
    }

    try {
      await deleteFlashSale(promotionId);
      setItems((current) => current.filter((item) => item.id !== promotionId));
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Khong the xoa flash sale.");
    }
  };

  const handleToggle = async (item: FlashSale) => {
    try {
      if (item.status === "ACTIVE") {
        await deactivateFlashSale(item.id);
      } else {
        await activateFlashSale(item.id);
      }
      await fetchFlashSales();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Khong the cap nhat flash sale.");
    }
  };

  return (
    <section className="marketing-section">
      <div className="marketing-toolbar">
        <div>
          <h2>Flash sale cua shop</h2>
          <p>Quan ly chuong trinh gia soc cho tung bien the san pham.</p>
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            setEditingId(null);
            setModalOpen(true);
          }}
          type="button"
        >
          + Tao flash sale
        </button>
      </div>

      <div className="marketing-summary-grid">
        <article className="summary-card">
          <span>Tong flash sale</span>
          <strong>{items.length}</strong>
        </article>
        <article className="summary-card">
          <span>Dang hoat dong</span>
          <strong>{items.filter((item) => item.status === "ACTIVE").length}</strong>
        </article>
        <article className="summary-card">
          <span>Tong ton uu dai</span>
          <strong>{items.reduce((sum, item) => sum + (item.stockLimit ?? 0), 0)}</strong>
        </article>
      </div>

      {loading ? <div className="marketing-state">Dang tai flash sale...</div> : null}
      {error ? <div className="marketing-state marketing-state-error">{error}</div> : null}

      {!loading && !error ? (
        items.length > 0 ? (
          <div className="marketing-table-shell">
            <table className="marketing-table">
              <thead>
                <tr>
                  <th>San pham</th>
                  <th>Gia</th>
                  <th>Kho uu dai</th>
                  <th>Thoi gian</th>
                  <th>Trang thai</th>
                  <th>Thao tac</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const variant = variantById.get(item.variantId);

                  return (
                    <tr key={item.id}>
                      <td>
                        <strong>{variant?.productName ?? item.name}</strong>
                        <span>{variant?.variantName ?? item.variantId.slice(0, 8)}</span>
                      </td>
                      <td>
                        <span>{formatCurrency(item.originalPrice)}</span>
                        <span className="sale-price">{formatCurrency(item.flashPrice)}</span>
                      </td>
                      <td>
                        <span>Tong: {item.stockLimit}</span>
                        <span>Con lai: {item.availableStock ?? item.stockLimit}</span>
                      </td>
                      <td>
                        <span>{formatDate(item.startTime)}</span>
                        <span>{formatDate(item.endTime)}</span>
                      </td>
                      <td>
                        <span className={`status-pill status-${item.status.toLowerCase()}`}>{item.status}</span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            className="btn-link"
                            onClick={() => {
                              setEditingId(item.id);
                              setModalOpen(true);
                            }}
                            type="button"
                          >
                            Sua
                          </button>
                          <button className="btn-link" onClick={() => void handleToggle(item)} type="button">
                            {item.status === "ACTIVE" ? "Tat" : "Bat"}
                          </button>
                          <button className="btn-link danger" onClick={() => void handleDelete(item.id)} type="button">
                            Xoa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="marketing-empty">
            <h3>Chua co flash sale nao</h3>
            <p>Tao mot flash sale moi de day cac bien the uu tien len dau.</p>
          </div>
        )
      ) : null}

      <FlashSaleFormModal
        editingId={editingId}
        onClose={() => setModalOpen(false)}
        onSaved={() => void fetchFlashSales()}
        open={modalOpen}
        shopId={shopId}
      />
    </section>
  );
};
