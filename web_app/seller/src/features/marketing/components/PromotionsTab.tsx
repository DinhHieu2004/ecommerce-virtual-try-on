import { useEffect, useState } from "react";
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
      setError(loadError instanceof Error ? loadError.message : "Khong the tai danh sach khuyen mai.");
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
    if (!window.confirm("Ban co chac muon xoa chuong trinh nay?")) {
      return;
    }

    try {
      await deletePromotion(promotionId);
      setPromotions((current) => current.filter((promotion) => promotion.id !== promotionId));
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Khong the xoa chuong trinh.");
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
      setError(actionError instanceof Error ? actionError.message : "Khong the cap nhat trang thai.");
    }
  };

  return (
    <section className="marketing-section">
      <div className="marketing-toolbar">
        <div>
          <h2>Khuyen mai cua shop</h2>
          <p>Tao va quan ly discount cho cac bien the san pham trong shop.</p>
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            setEditingId(null);
            setModalOpen(true);
          }}
          type="button"
        >
          + Tao khuyen mai
        </button>
      </div>

      <div className="marketing-summary-grid">
        <article className="summary-card">
          <span>Tong chuong trinh</span>
          <strong>{promotions.length}</strong>
        </article>
        <article className="summary-card">
          <span>Dang hoat dong</span>
          <strong>{promotions.filter((item) => item.status === "ACTIVE").length}</strong>
        </article>
        <article className="summary-card">
          <span>Da len lich</span>
          <strong>{promotions.filter((item) => item.status === "SCHEDULED").length}</strong>
        </article>
      </div>

      {loading ? <div className="marketing-state">Dang tai danh sach khuyen mai...</div> : null}
      {error ? <div className="marketing-state marketing-state-error">{error}</div> : null}

      {!loading && !error ? (
        promotions.length > 0 ? (
          <div className="marketing-table-shell">
            <table className="marketing-table">
              <thead>
                <tr>
                  <th>Chuong trinh</th>
                  <th>Muc giam</th>
                  <th>San pham</th>
                  <th>Thoi gian</th>
                  <th>Trang thai</th>
                  <th>Thao tac</th>
                </tr>
              </thead>
              <tbody>
                {promotions.map((promotion) => (
                  <tr key={promotion.id}>
                    <td>
                      <strong>{promotion.name}</strong>
                      <span>{promotion.description || `${promotion.items.length} bien the duoc ap dung`}</span>
                    </td>
                    <td>{describeDiscount(promotion)}</td>
                    <td>{promotion.items.length} bien the</td>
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
                          Sua
                        </button>
                        <button className="btn-link" onClick={() => void handleToggle(promotion)} type="button">
                          {promotion.status === "ACTIVE" ? "Tat" : "Bat"}
                        </button>
                        <button className="btn-link danger" onClick={() => void handleDelete(promotion.id)} type="button">
                          Xoa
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
            <h3>Chua co chuong trinh khuyen mai nao</h3>
            <p>Bat dau bang cach tao discount moi cho cac bien the trong shop.</p>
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
