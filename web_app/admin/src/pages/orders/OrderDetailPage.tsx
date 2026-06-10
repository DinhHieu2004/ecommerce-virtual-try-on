import { useEffect, useMemo, useState, type FormEvent } from "react";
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
        setError(loadError instanceof Error ? loadError.message : "Không thể tải chi tiết đơn hàng.");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id) return;
    try {
      setSaving(true);
      setError(null);
      setMessage(null);
      const updated = await orderApi.updateStatus(id, { status, refundCompleted });
      setOrder(updated);
      setMessage("Đã cập nhật đơn hàng.");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Không thể cập nhật đơn hàng.");
    } finally {
      setSaving(false);
    }
  };

  const itemCount = useMemo(() => order?.items.length ?? 0, [order]);

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">Order detail</p>
          <h1>Chi tiết đơn hàng</h1>
          <p>Bố cục gọn hơn, một khối thông tin chính và một khối thao tác rõ ràng.</p>
        </div>
        <button className="admin-back-btn" onClick={() => navigate("/orders")}>
          Quay lại
        </button>
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {message ? <div className="admin-notice success">{message}</div> : null}

      {loading ? (
        <div className="admin-empty">Đang tải...</div>
      ) : !order ? (
        <div className="admin-empty">Không tìm thấy đơn hàng.</div>
      ) : (
        <>
          <div className="admin-stats">
            <article className="admin-stat-card">
              <span>Order</span>
              <strong>{order.orderId.slice(0, 8)}</strong>
            </article>
            <article className="admin-stat-card">
              <span>Trạng thái</span>
              <strong>{order.status}</strong>
            </article>
            <article className="admin-stat-card">
              <span>Số item</span>
              <strong>{itemCount}</strong>
            </article>
            <article className="admin-stat-card">
              <span>Refund</span>
              <strong>{order.refundCompleted ? "Yes" : "No"}</strong>
            </article>
          </div>

          <div className="admin-detail-grid">
            <section className="admin-card admin-detail-panel">
              <div className="admin-detail-head">
                <div>
                  <h3 style={{ margin: 0 }}>Thông tin đơn hàng</h3>
                  <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>{order.orderId}</p>
                </div>
                <span className={`admin-status ${statusTone(order.status)}`}>{order.status}</span>
              </div>

              <div className="admin-detail-meta">
                <div className="admin-detail-stack">
                  <span className="admin-detail-label">User</span>
                  <p>{order.userId}</p>
                </div>
                <div className="admin-detail-stack">
                  <span className="admin-detail-label">Total</span>
                  <p>{order.totalAmount ?? order.totalPrice ?? "--"}</p>
                </div>
                <div className="admin-detail-stack">
                  <span className="admin-detail-label">Created at</span>
                  <p>{order.createdAt ? new Date(order.createdAt).toLocaleString() : "--"}</p>
                </div>
                <div className="admin-detail-stack">
                  <span className="admin-detail-label">Completed at</span>
                  <p>{order.completedAt ? new Date(order.completedAt).toLocaleString() : "--"}</p>
                </div>
              </div>

              <div className="admin-detail-stack">
                <div className="admin-detail-head">
                  <h3 style={{ margin: 0 }}>Danh sách item</h3>
                </div>
                <div className="admin-table-shell">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Sản phẩm</th>
                        <th>Variant</th>
                        <th>Số lượng</th>
                        <th>Giá</th>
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
                  <h3 style={{ margin: 0 }}>Cập nhật</h3>
                  <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>Chỉ giữ đúng các trường admin cần sửa.</p>
                </div>
              </div>

              <label>
                <span className="admin-detail-label">Trạng thái</span>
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
                <span>Refund completed</span>
              </label>

              <button type="submit" disabled={saving}>
                {saving ? "Đang lưu..." : "Lưu thay đổi"}
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
