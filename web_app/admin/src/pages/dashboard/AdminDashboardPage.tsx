import { useEffect, useState } from "react";
import { dashboardApi, type AdminDashboardResponse } from "../../features/dashboard/api";
import "./AdminDashboardPage.css";

const formatCurrency = (value: unknown) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

export function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState<AdminDashboardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        setDashboard(await dashboardApi.getAdminDashboard());
      } catch (loadError) {
        setDashboard(null);
        setError(loadError instanceof Error ? loadError.message : "Không thể tải dashboard.");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, []);

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">Admin dashboard</p>
          <h1>Operations overview</h1>
          <p>Tổng hợp user, order, revenue, refund và top sản phẩm bán chạy.</p>
        </div>
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}

      <div className="admin-stats">
        <article className="admin-stat-card">
          <span>Total users</span>
          <strong>{loading ? "..." : dashboard?.totalUsers ?? 0}</strong>
        </article>
        <article className="admin-stat-card">
          <span>Total orders</span>
          <strong>{loading ? "..." : dashboard?.totalOrders ?? 0}</strong>
        </article>
        <article className="admin-stat-card">
          <span>Revenue</span>
          <strong>{loading ? "..." : formatCurrency(dashboard?.revenue)}</strong>
        </article>
        <article className="admin-stat-card">
          <span>Refund count</span>
          <strong>{loading ? "..." : dashboard?.refundCount ?? 0}</strong>
        </article>
      </div>

      <div className="admin-card" style={{ marginTop: 16 }}>
        <div className="admin-detail-head">
          <div>
            <h3 style={{ margin: 0 }}>Top selling products</h3>
            <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>Xếp hạng theo số lượng bán.</p>
          </div>
        </div>

        {loading ? (
          <div className="admin-empty">Đang tải báo cáo...</div>
        ) : (dashboard?.topSellingProducts ?? []).length === 0 ? (
          <div className="admin-empty">Chưa có dữ liệu top sản phẩm.</div>
        ) : (
          <div className="admin-table-shell">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Sản phẩm</th>
                  <th>Đã bán</th>
                  <th>Doanh thu</th>
                </tr>
              </thead>
              <tbody>
                {(dashboard?.topSellingProducts ?? []).map((item) => (
                  <tr key={item.productId}>
                    <td>
                      <div className="admin-table-user">
                        <div className="admin-user-avatar">P</div>
                        <div>
                          <strong>{item.productName || item.productId}</strong>
                          <span>{item.productId}</span>
                        </div>
                      </div>
                    </td>
                    <td>{item.soldQuantity}</td>
                    <td>{formatCurrency(item.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
