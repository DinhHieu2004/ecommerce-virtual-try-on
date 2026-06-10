import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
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
      setError(loadError instanceof Error ? loadError.message : t("marketing.flashSales.error"));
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
    if (!window.confirm(t("marketing.flashSales.deleteConfirm"))) {
      return;
    }

    try {
      await deleteFlashSale(promotionId);
      setItems((current) => current.filter((item) => item.id !== promotionId));
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : t("marketing.flashSales.deleteError"));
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
      setError(actionError instanceof Error ? actionError.message : t("marketing.flashSales.updateError"));
    }
  };

  return (
    <section className="marketing-section">
      <div className="marketing-toolbar">
        <div>
          <h2>{t("marketing.flashSales.section")}</h2>
          <p>{t("marketing.flashSales.sectionDesc")}</p>
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            setEditingId(null);
            setModalOpen(true);
          }}
          type="button"
        >
          {t("marketing.flashSales.create")}
        </button>
      </div>

      <div className="marketing-summary-grid">
        <article className="summary-card">
          <span>{t("marketing.flashSales.total")}</span>
          <strong>{items.length}</strong>
        </article>
        <article className="summary-card">
          <span>{t("marketing.flashSales.active")}</span>
          <strong>{items.filter((item) => item.status === "ACTIVE").length}</strong>
        </article>
        <article className="summary-card">
          <span>{t("marketing.flashSales.totalDiscount")}</span>
          <strong>{items.reduce((sum, item) => sum + (item.stockLimit ?? 0), 0)}</strong>
        </article>
      </div>

      {loading ? <div className="marketing-state">{t("marketing.flashSales.loading")}</div> : null}
      {error ? <div className="marketing-state marketing-state-error">{error}</div> : null}

      {!loading && !error ? (
        items.length > 0 ? (
          <div className="marketing-table-shell">
            <table className="marketing-table">
              <thead>
                <tr>
                  <th>{t("marketing.flashSales.table.product")}</th>
                  <th>{t("marketing.flashSales.table.price")}</th>
                  <th>{t("marketing.flashSales.table.stock")}</th>
                  <th>{t("marketing.flashSales.table.time")}</th>
                  <th>{t("marketing.flashSales.table.status")}</th>
                  <th>{t("marketing.flashSales.table.actions")}</th>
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
                        <span>{t("marketing.flashSales.table.stockTotal", { count: item.stockLimit })}</span>
                        <span>{t("marketing.flashSales.table.stockRemaining", { count: item.availableStock ?? item.stockLimit })}</span>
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
                            {t("marketing.flashSales.table.edit")}
                          </button>
                          <button className="btn-link" onClick={() => void handleToggle(item)} type="button">
                            {t("marketing.flashSales.table.toggle", { status: item.status })}
                          </button>
                          <button className="btn-link danger" onClick={() => void handleDelete(item.id)} type="button">
                            {t("marketing.flashSales.table.delete")}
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
            <h3>{t("marketing.flashSales.empty")}</h3>
            <p>{t("marketing.flashSales.emptyDesc")}</p>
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
