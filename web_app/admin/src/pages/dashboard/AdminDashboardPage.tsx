import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  dashboardApi,
  type AdminDashboardResponse,
  type DashboardAnalyticsResponse,
  type DashboardStatusBreakdown,
  type DashboardTimeSeriesPoint,
  type TopSellingProductResponse,
} from "../../features/dashboard/api";
import "./AdminDashboardPage.css";

const formatCurrency = (value: unknown) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const toInputDate = (date: Date) => date.toISOString().slice(0, 10);

const defaultRange = () => {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 364);
  return { from: toInputDate(start), to: toInputDate(end) };
};

function RevenueChart({ data }: { data: DashboardTimeSeriesPoint[] }) {
  const { t } = useTranslation();
  const width = 720;
  const height = 240;
  const padding = 32;
  const maxRevenue = Math.max(...data.map((item) => Number(item.revenue || 0)), 1);
  const maxOrders = Math.max(...data.map((item) => Number(item.orders || 0)), 1);
  const step = data.length > 1 ? (width - padding * 2) / (data.length - 1) : 0;
  const points = data.map((item, index) => {
    const x = padding + index * step;
    const y = height - padding - (Number(item.revenue || 0) / maxRevenue) * (height - padding * 2);
    return `${x},${y}`;
  });

  return (
    <div className="analytics-chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={t("dashboard.revenueTrend")}>
        <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} />
        <line x1={padding} y1={padding} x2={padding} y2={height - padding} />
        <polyline points={points.join(" ")} />
        {data.map((item, index) => {
          const x = padding + index * step;
          const revenueY = height - padding - (Number(item.revenue || 0) / maxRevenue) * (height - padding * 2);
          const barHeight = (Number(item.orders || 0) / maxOrders) * (height - padding * 2);
          return (
            <g key={item.date}>
              <rect x={x - 4} y={height - padding - barHeight} width="8" height={barHeight} />
              <circle cx={x} cy={revenueY} r="4" />
            </g>
          );
        })}
      </svg>
      <div className="analytics-chart-labels">
        <span>{data[0]?.date ?? "--"}</span>
        <span>{data[data.length - 1]?.date ?? "--"}</span>
      </div>
    </div>
  );
}

function StatusBars({ data }: { data: DashboardStatusBreakdown[] }) {
  const { t } = useTranslation();
  const visible = data.filter((item) => item.count > 0);
  const max = Math.max(...visible.map((item) => item.count), 1);

  if (visible.length === 0) {
    return <div className="admin-empty">{t("dashboard.emptyStatuses")}</div>;
  }

  return (
    <div className="analytics-bars">
      {visible.map((item) => (
        <div className="analytics-bar-row" key={item.status}>
          <span>{item.status}</span>
          <div>
            <i style={{ width: `${Math.max(4, (item.count / max) * 100)}%` }} />
          </div>
          <strong>{item.count}</strong>
        </div>
      ))}
    </div>
  );
}

function TopProductsList({ products }: { products: TopSellingProductResponse[] }) {
  const { t } = useTranslation();
  if (products.length === 0) {
    return <div className="admin-empty">{t("dashboard.emptyTopProducts")}</div>;
  }

  return (
    <div className="analytics-products">
      {products.map((item) => (
        <div className="analytics-product-row" key={item.productId}>
          <div>
            <strong>{item.productName || item.productId}</strong>
            <span>{t("dashboard.soldCount", { count: item.soldQuantity })}</span>
          </div>
          <b>{formatCurrency(item.revenue)}</b>
        </div>
      ))}
    </div>
  );
}

export function AdminDashboardPage() {
  const { t } = useTranslation();
  const [dashboard, setDashboard] = useState<AdminDashboardResponse | null>(null);
  const [analytics, setAnalytics] = useState<DashboardAnalyticsResponse | null>(null);
  const [range, setRange] = useState(defaultRange);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        setDashboard(await dashboardApi.getAdminDashboard());
      } catch (loadError) {
        setDashboard(null);
        setError(loadError instanceof Error ? loadError.message : t("dashboard.loadError"));
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [t]);

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        setAnalyticsLoading(true);
        setError(null);
        setAnalytics(await dashboardApi.getAdminAnalytics(range));
      } catch (loadError) {
        setAnalytics(null);
        setError(loadError instanceof Error ? loadError.message : t("dashboard.loadError"));
      } finally {
        setAnalyticsLoading(false);
      }
    };

    void loadAnalytics();
  }, [range, t]);

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">{t("dashboard.kicker")}</p>
          <h1>{t("dashboard.title")}</h1>
          <p>{t("dashboard.subtitle")}</p>
        </div>
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}

      <div className="analytics-toolbar">
        <label>
          <span>{t("dashboard.from")}</span>
          <input type="date" value={range.from} onChange={(event) => setRange((prev) => ({ ...prev, from: event.target.value }))} />
        </label>
        <label>
          <span>{t("dashboard.to")}</span>
          <input type="date" value={range.to} onChange={(event) => setRange((prev) => ({ ...prev, to: event.target.value }))} />
        </label>
      </div>

      <div className="admin-stats">
        <article className="admin-stat-card">
          <span>{t("dashboard.totalUsers")}</span>
          <strong>{loading ? "..." : dashboard?.totalUsers ?? 0}</strong>
        </article>
        <article className="admin-stat-card">
          <span>{t("dashboard.totalOrders")}</span>
          <strong>{loading ? "..." : dashboard?.totalOrders ?? 0}</strong>
        </article>
        <article className="admin-stat-card">
          <span>{t("dashboard.revenue")}</span>
          <strong>{loading ? "..." : formatCurrency(dashboard?.revenue)}</strong>
        </article>
        <article className="admin-stat-card">
          <span>{t("dashboard.refundCount")}</span>
          <strong>{loading ? "..." : dashboard?.refundCount ?? 0}</strong>
        </article>
      </div>

      <div className="admin-stats">
        <article className="admin-stat-card">
          <span>{t("dashboard.rangeOrders")}</span>
          <strong>{analyticsLoading ? "..." : analytics?.totalOrders ?? 0}</strong>
        </article>
        <article className="admin-stat-card">
          <span>{t("dashboard.completed")}</span>
          <strong>{analyticsLoading ? "..." : analytics?.completedOrders ?? 0}</strong>
        </article>
        <article className="admin-stat-card">
          <span>{t("dashboard.rangeRevenue")}</span>
          <strong>{analyticsLoading ? "..." : formatCurrency(analytics?.revenue)}</strong>
        </article>
        <article className="admin-stat-card">
          <span>{t("dashboard.averageOrder")}</span>
          <strong>{analyticsLoading ? "..." : formatCurrency(analytics?.averageOrderValue)}</strong>
        </article>
      </div>

      <div className="analytics-grid">
        <section className="admin-card analytics-panel analytics-panel-wide">
          <div className="admin-detail-head">
            <div>
              <h3>{t("dashboard.revenueOrders")}</h3>
              <p>{t("dashboard.revenueOrdersHint")}</p>
            </div>
          </div>
          {analyticsLoading ? <div className="admin-empty">{t("dashboard.loadingReport")}</div> : <RevenueChart data={analytics?.revenueSeries ?? []} />}
        </section>
        <section className="admin-card analytics-panel">
          <div className="admin-detail-head">
            <div>
              <h3>{t("dashboard.statusBreakdown")}</h3>
              <p>{t("dashboard.statusBreakdownHint")}</p>
            </div>
          </div>
          {analyticsLoading ? <div className="admin-empty">{t("dashboard.loadingReport")}</div> : <StatusBars data={analytics?.statusBreakdown ?? []} />}
        </section>
        <section className="admin-card analytics-panel">
          <div className="admin-detail-head">
            <div>
              <h3>{t("dashboard.topProductsRange")}</h3>
              <p>{t("dashboard.completedOnly")}</p>
            </div>
          </div>
          {analyticsLoading ? <div className="admin-empty">{t("dashboard.loadingReport")}</div> : <TopProductsList products={analytics?.topSellingProducts ?? []} />}
        </section>
      </div>

      <div className="admin-card" style={{ marginTop: 16 }}>
        <div className="admin-detail-head">
          <div>
            <h3 style={{ margin: 0 }}>{t("dashboard.topSellingProducts")}</h3>
            <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>{t("dashboard.topSellingSubtitle")}</p>
          </div>
        </div>

        {loading ? (
          <div className="admin-empty">{t("dashboard.loadingReport")}</div>
        ) : (dashboard?.topSellingProducts ?? []).length === 0 ? (
          <div className="admin-empty">{t("dashboard.emptyTopProducts")}</div>
        ) : (
          <div className="admin-table-shell">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{t("dashboard.product")}</th>
                  <th>{t("dashboard.sold")}</th>
                  <th>{t("dashboard.productRevenue")}</th>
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
