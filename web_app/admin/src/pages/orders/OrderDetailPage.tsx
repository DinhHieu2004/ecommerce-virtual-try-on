import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { orderApi, type OrderResponse } from "../../features/orders/api";

const STATUS_OPTIONS = ["CREATED", "CONFIRMED", "PROCESSING", "SHIPPING", "COMPLETED", "CANCELLED", "REFUNDED", "REJECTED", "PENDING"];

const statusTone = (status: string) => {
  if (status === "COMPLETED") return "completed";
  if (status === "CANCELLED" || status === "REJECTED" || status === "REFUNDED") return "cancelled";
  if (status === "PROCESSING" || status === "SHIPPING") return "processing";
  if (status === "PENDING") return "pending";
  return "investigating";
};

export function OrderDetailPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [status, setStatus] = useState("PENDING");
  const [refundCompleted, setRefundCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const data = await orderApi.getOrder(id);
        setOrder(data);
        setStatus(data.status);
        setRefundCompleted(data.refundCompleted);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : t("orders.detailLoadError"));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id, t]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id) return;
    try {
      setSaving(true);
      setError(null);
      setMessage(null);
      const updated = await orderApi.updateStatus(id, { status, refundCompleted });
      setOrder(updated);
      setMessage(t("orders.updated"));
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t("orders.updateError"));
    } finally {
      setSaving(false);
    }
  };

  const itemCount = useMemo(() => order?.items.length ?? 0, [order]);

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">{t("orders.detailKicker")}</p>
          <h1>{t("orders.detailTitle")}</h1>
          <p>{t("orders.detailSubtitle")}</p>
        </div>
        <button className="admin-back-btn" onClick={() => navigate("/orders")}>
          {t("orders.back")}
        </button>
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {message ? <div className="admin-notice success">{message}</div> : null}

      {loading ? (
        <div className="admin-empty">{t("orders.loadingDetail")}</div>
      ) : !order ? (
        <div className="admin-empty">{t("orders.notFound")}</div>
      ) : (
        <>
          <div className="admin-stats">
            <article className="admin-stat-card">
              <span>{t("orders.order")}</span>
              <strong>{order.orderId.slice(0, 8)}</strong>
            </article>
            <article className="admin-stat-card">
              <span>{t("common.status")}</span>
              <strong>{order.status}</strong>
            </article>
            <article className="admin-stat-card">
              <span>{t("orders.itemCount")}</span>
              <strong>{itemCount}</strong>
            </article>
            <article className="admin-stat-card">
              <span>{t("orders.refund")}</span>
              <strong>{order.refundCompleted ? t("common.yes") : t("common.no")}</strong>
            </article>
          </div>

          <div className="admin-detail-grid">
            <section className="admin-card admin-detail-panel">
              <div className="admin-detail-head">
                <div>
                  <h3 style={{ margin: 0 }}>{t("orders.orderInfo")}</h3>
                  <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>{order.orderId}</p>
                </div>
                <span className={`admin-status ${statusTone(order.status)}`}>{order.status}</span>
              </div>

              <div className="admin-detail-meta">
                <div className="admin-detail-stack">
                  <span className="admin-detail-label">{t("common.user")}</span>
                  <p>{order.userId}</p>
                </div>
                <div className="admin-detail-stack">
                  <span className="admin-detail-label">{t("common.total")}</span>
                  <p>{order.totalAmount ?? order.totalPrice ?? "--"}</p>
                </div>
                <div className="admin-detail-stack">
                  <span className="admin-detail-label">{t("orders.createdAt")}</span>
                  <p>{order.createdAt ? new Date(order.createdAt).toLocaleString() : "--"}</p>
                </div>
                <div className="admin-detail-stack">
                  <span className="admin-detail-label">{t("orders.completedAt")}</span>
                  <p>{order.completedAt ? new Date(order.completedAt).toLocaleString() : "--"}</p>
                </div>
              </div>

              <div className="admin-detail-stack">
                <div className="admin-detail-head">
                  <h3 style={{ margin: 0 }}>{t("orders.itemList")}</h3>
                </div>
                <div className="admin-table-shell">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>{t("dashboard.product")}</th>
                        <th>{t("common.variant")}</th>
                        <th>{t("orders.quantity")}</th>
                        <th>{t("orders.price")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.items.map((item) => (
                        <tr key={item.orderItemId}>
                          <td>
                            <div className="admin-table-user">
                              <div className="admin-user-avatar">P</div>
                              <div>
                                <strong>{item.productName || item.productId || "--"}</strong>
                                <span>{item.productId || "--"}</span>
                              </div>
                            </div>
                          </td>
                          <td>{item.variantInfo || "--"}</td>
                          <td>{item.quantity ?? "--"}</td>
                          <td>{item.finalPrice ?? "--"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            <form className="admin-card admin-detail-panel" onSubmit={handleSubmit}>
              <div className="admin-detail-head">
                <div>
                  <h3 style={{ margin: 0 }}>{t("orders.update")}</h3>
                  <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>{t("orders.updateSubtitle")}</p>
                </div>
              </div>

              <label>
                <span className="admin-detail-label">{t("common.status")}</span>
                <select value={status} onChange={(event) => setStatus(event.target.value)}>
                  {STATUS_OPTIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label className="admin-switch">
                <input type="checkbox" checked={refundCompleted} onChange={(event) => setRefundCompleted(event.target.checked)} />
                <span>{t("orders.refundCompleted")}</span>
              </label>

              <button type="submit" disabled={saving}>
                {saving ? t("orders.saving") : t("orders.saveChanges")}
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
