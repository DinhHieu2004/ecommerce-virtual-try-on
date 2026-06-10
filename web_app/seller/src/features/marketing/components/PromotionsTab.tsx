import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  activatePromotion,
  deactivatePromotion,
  deletePromotion,
  listPromotions,
} from "../api/promotions";
import { listProductVariantsByShop } from "../api/products";
import { PromotionFormModal } from "./PromotionFormModal";
import type { Promotion } from "../types/promotion";

type Props = {
  shopId: string;
};

function formatDate(value: string) {
  return new Date(value).toLocaleString("vi-VN");
}

function describeDiscount(promotion: Promotion) {
  return promotion.discountType === "PERCENTAGE"
    ? `${promotion.discountValue}%`
    : new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
      }).format(promotion.discountValue);
}

export const PromotionsTab = ({ shopId }: Props) => {
  const { t } = useTranslation();
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const fetchPromotions = async () => {
    setLoading(true);
    setError(null);

    try {
      const [result, productVariants] = await Promise.all([
        listPromotions({ type: "NORMAL" }),
        listProductVariantsByShop(shopId, { page: 1, size: 50 }),
      ]);
      const ownVariantIds = new Set(productVariants.map((item) => item.variantId));
      setPromotions(
        result.filter((promotion) => promotion.items.every((item) => ownVariantIds.has(item.variantId))),
      );
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t("marketing.promotions.loadError"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (shopId) {
      void fetchPromotions();
    }
  }, [shopId]);

  const handleDelete = async (promotionId: string) => {
    if (!window.confirm(t("marketing.promotions.deleteConfirm"))) {
      return;
    }

    try {
      await deletePromotion(promotionId);
      setPromotions((current) => current.filter((promotion) => promotion.id !== promotionId));
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : t("marketing.promotions.deleteError"));
    }
  };

  const handleToggle = async (promotion: Promotion) => {
    try {
      if (promotion.status === "ACTIVE") {
        await deactivatePromotion(promotion.id);
      } else {
        await activatePromotion(promotion.id);
      }
      await fetchPromotions();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : t("marketing.promotions.updateError"));
    }
  };

  return (
    <section className="marketing-section">
      <div className="marketing-toolbar">
        <div>
          <h2>{t("marketing.promotions.section")}</h2>
          <p>{t("marketing.promotions.sectionDesc")}</p>
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            setEditingId(null);
            setModalOpen(true);
          }}
          type="button"
        >
          {t("marketing.promotions.create")}
        </button>
      </div>

      <div className="marketing-summary-grid">
        <article className="summary-card">
          <span>{t("marketing.promotions.total")}</span>
          <strong>{promotions.length}</strong>
        </article>
        <article className="summary-card">
          <span>{t("marketing.promotions.active")}</span>
          <strong>{promotions.filter((item) => item.status === "ACTIVE").length}</strong>
        </article>
        <article className="summary-card">
          <span>{t("marketing.promotions.scheduled")}</span>
          <strong>{promotions.filter((item) => item.status === "SCHEDULED").length}</strong>
        </article>
      </div>

      {loading ? <div className="marketing-state">{t("marketing.promotions.loading")}</div> : null}
      {error ? <div className="marketing-state marketing-state-error">{error}</div> : null}

      {!loading && !error ? (
        promotions.length > 0 ? (
          <div className="marketing-table-shell">
            <table className="marketing-table">
              <thead>
                <tr>
                  <th>{t("marketing.promotions.table.name")}</th>
                  <th>{t("marketing.promotions.table.discount")}</th>
                  <th>{t("marketing.promotions.table.products")}</th>
                  <th>{t("marketing.promotions.table.time")}</th>
                  <th>{t("marketing.promotions.table.status")}</th>
                  <th>{t("marketing.promotions.table.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {promotions.map((promotion) => (
                  <tr key={promotion.id}>
                    <td>
                      <strong>{promotion.name}</strong>
                      <span>{promotion.description || t("marketing.promotions.table.variants", { count: promotion.items.length })}</span>
                    </td>
                    <td>{describeDiscount(promotion)}</td>
                    <td>{t("marketing.promotions.table.variants.applied", { count: promotion.items.length })}</td>
                    <td>
                      <span>{formatDate(promotion.startTime)}</span>
                      <span>{formatDate(promotion.endTime)}</span>
                    </td>
                    <td>
                      <span className={`status-pill status-${promotion.status.toLowerCase()}`}>
                        {promotion.status}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          className="btn-link"
                          onClick={() => {
                            setEditingId(promotion.id);
                            setModalOpen(true);
                          }}
                          type="button"
                        >
                          {t("marketing.promotions.edit")}
                        </button>
                        <button className="btn-link" onClick={() => void handleToggle(promotion)} type="button">
                          {t("marketing.promotions.toggle", { status: promotion.status })}
                        </button>
                        <button className="btn-link danger" onClick={() => void handleDelete(promotion.id)} type="button">
                          {t("marketing.promotions.delete")}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="marketing-empty">
            <h3>{t("marketing.promotions.empty")}</h3>
            <p>{t("marketing.promotions.emptyDesc")}</p>
          </div>
        )
      ) : null}

      <PromotionFormModal
        editingId={editingId}
        onClose={() => setModalOpen(false)}
        onSaved={() => void fetchPromotions()}
        open={modalOpen}
        shopId={shopId}
      />
    </section>
  );
};
