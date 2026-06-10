import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { orderApi, type AdminOrderSummaryResponse } from "../../features/orders/api";

const STATUS_OPTIONS = ["ALL", "CREATED", "CONFIRMED", "PROCESSING", "SHIPPING", "COMPLETED", "CANCELLED", "REFUNDED", "REJECTED", "PENDING"];

export function OrdersPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<AdminOrderSummaryResponse[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await orderApi.getOrders(status === "ALL" ? undefined : status, page, 10);
        setOrders(response.data);
        setTotalPages(Math.max(1, response.totalPages));
      } catch (loadError) {
        setOrders([]);
        setError(loadError instanceof Error ? loadError.message : "Khong the tai danh sach don hang.");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [page, status]);

  useEffect(() => {
    setPage(1);
  }, [status]);

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">Order management</p>
          <h1>Don hang</h1>
          <p>Xem va cap nhat trang thai don hang.</p>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-chip-group">
          {STATUS_OPTIONS.map((item) => (
            <button key={item} type="button" className={`admin-chip ${status === item ? "active" : ""}`} onClick={() => setStatus(item)}>
              {item}
            </button>
          ))}
        </div>
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {loading ? (
        <div className="admin-empty">Dang tai don hang...</div>
      ) : orders.length === 0 ? (
        <div className="admin-empty">Khong co don hang.</div>
      ) : (
        <>
          <div className="admin-table-shell">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>User</th>
                  <th>Status</th>
                  <th>Refund</th>
                  <th>Total</th>
                  <th className="admin-table-actions">Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.orderId}>
                    <td>{order.orderId}</td>
                    <td>{order.userId}</td>
                    <td>{order.status}</td>
                    <td>{order.refundCompleted ? "Yes" : "No"}</td>
                    <td>{order.totalPrice ?? "--"}</td>
                    <td className="admin-table-actions">
                      <button type="button" onClick={() => navigate(`/orders/${order.orderId}`)}>
                        Xem chi tiet
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="admin-pagination">
            <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
              Trang truoc
            </button>
            <span>
              Trang {page} / {totalPages}
            </span>
            <button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages}>
              Trang sau
            </button>
          </div>
        </>
      )}
    </div>
  );
}
