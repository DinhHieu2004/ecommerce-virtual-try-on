import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { LanguageSwitcher } from "../../components/LanguageSwitcher";
import { TranslationSample } from "../../components/TranslationSample";
import { useSellerPortal } from "../../context/SellerPortalContext";
import {
  getSellerDashboardAnalytics,
  type DashboardAnalyticsResponse,
  type DashboardStatusBreakdown,
  type DashboardTimeSeriesPoint,
  type TopSellingProductResponse,
} from "../../features/dashboard/api";
import "./DashboardHomePage.css";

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

function RevenueChart({ data, label }: { data: DashboardTimeSeriesPoint[]; label: string }) {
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
    <div className="seller-chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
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
      <div className="seller-chart-labels">
        <span>{data[0]?.date ?? "--"}</span>
        <span>{data[data.length - 1]?.date ?? "--"}</span>
      </div>
    </div>
  );
}

function StatusBars({ data, emptyLabel }: { data: DashboardStatusBreakdown[]; emptyLabel: string }) {
  const visible = data.filter((item) => item.count > 0);
  const max = Math.max(...visible.map((item) => item.count), 1);

  if (visible.length === 0) {
    return <div className="seller-empty">{emptyLabel}</div>;
  }

  return (
    <div className="seller-bars">
      {visible.map((item) => (
        <div className="seller-bar-row" key={item.status}>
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

function TopProductsList({
  products,
  emptyLabel,
  soldLabel,
}: {
  products: TopSellingProductResponse[];
  emptyLabel: string;
  soldLabel: (count: number) => string;
}) {
  if (products.length === 0) {
    return <div className="seller-empty">{emptyLabel}</div>;
  }

  return (
    <div className="seller-products">
      {products.map((item) => (
        <div className="seller-product-row" key={item.productId}>
          <div>
            <strong>{item.productName || item.productId}</strong>
            <span>{soldLabel(item.soldQuantity)}</span>
          </div>
          <b>{formatCurrency(item.revenue)}</b>
        </div>
      ))}
    </div>
  );
}

export function DashboardHomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { shop } = useSellerPortal();
  const [range, setRange] = useState(defaultRange);
  const [analytics, setAnalytics] = useState<DashboardAnalyticsResponse | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  const createdDate = shop?.createdAt ? new Date(shop.createdAt).toLocaleDateString("vi-VN") : "--";
  const fallbackName = shop?.name ?? t("layout.defaultSeller");

  useEffect(() => {
    const load = async () => {
      try {
        setLoadingAnalytics(true);
        setAnalyticsError(null);
        setAnalytics(await getSellerDashboardAnalytics(range));
      } catch (error) {
        setAnalytics(null);
        setAnalyticsError(error instanceof Error ? error.message : t("dashboard.analytics.loadError"));
      } finally {
        setLoadingAnalytics(false);
      }
    };

    void load();
  }, [range, t]);

  return (
    <div className="seller-home">
      <section className="seller-home-hero">
        <div>
          <p className="section-kicker">{t("dashboard.kicker")}</p>
          <h1>{t("dashboard.title", { name: fallbackName })}</h1>
          <p>{t("dashboard.description")}</p>
        </div>

        <div className="hero-actions">
          <button onClick={() => navigate("/products")}>{t("dashboard.manageProducts")}</button>
          <button className="ghost" onClick={() => navigate("/shop")}>
            {t("dashboard.viewShop")}
          </button>
          <LanguageSwitcher />
        </div>
      </section>

      <TranslationSample name={fallbackName} />

      {analyticsError ? <div className="seller-notice error">{analyticsError}</div> : null}

      <section className="seller-filter-panel">
        <label>
          <span>{t("dashboard.analytics.from")}</span>
          <input type="date" value={range.from} onChange={(event) => setRange((prev) => ({ ...prev, from: event.target.value }))} />
        </label>
        <label>
          <span>{t("dashboard.analytics.to")}</span>
          <input type="date" value={range.to} onChange={(event) => setRange((prev) => ({ ...prev, to: event.target.value }))} />
        </label>
      </section>

      <section className="seller-home-grid">
        <article className="overview-card accent">
          <span>{t("dashboard.shopStatus")}</span>
          <strong>{shop?.status ?? "ACTIVE"}</strong>
          <p>{t("dashboard.shopStatusDescription")}</p>
        </article>
        <article className="overview-card">
          <span>{t("dashboard.shopCode")}</span>
          <strong>{shop?.shopId ?? t("common.notAvailable")}</strong>
          <p>{t("dashboard.shopCodeDescription")}</p>
        </article>
        <article className="overview-card">
          <span>{t("dashboard.createdDate")}</span>
          <strong>{createdDate}</strong>
          <p>{t("dashboard.createdDateDescription")}</p>
        </article>
      </section>

      <section className="seller-home-grid">
        <article className="overview-card">
          <span>{t("dashboard.analytics.ordersInRange")}</span>
          <strong>{loadingAnalytics ? "..." : analytics?.totalOrders ?? 0}</strong>
          <p>{t("dashboard.analytics.ordersInRangeDescription")}</p>
        </article>
        <article className="overview-card">
          <span>{t("dashboard.analytics.revenue")}</span>
          <strong>{loadingAnalytics ? "..." : formatCurrency(analytics?.revenue)}</strong>
          <p>{t("dashboard.analytics.revenueDescription")}</p>
        </article>
        <article className="overview-card">
          <span>{t("dashboard.analytics.averageOrder")}</span>
          <strong>{loadingAnalytics ? "..." : formatCurrency(analytics?.averageOrderValue)}</strong>
          <p>{t("dashboard.analytics.averageOrderDescription")}</p>
        </article>
      </section>

      <section className="seller-analytics-grid">
        <article className="next-step-panel seller-analytics-wide">
          <div>
            <p className="section-kicker">{t("dashboard.analytics.kicker")}</p>
            <h2>{t("dashboard.analytics.revenueOrders")}</h2>
          </div>
          {loadingAnalytics ? <div className="seller-empty">{t("dashboard.analytics.loadingReport")}</div> : <RevenueChart data={analytics?.revenueSeries ?? []} label={t("dashboard.analytics.revenueTrend")} />}
        </article>
        <article className="next-step-panel">
          <div>
            <p className="section-kicker">{t("dashboard.analytics.orderKicker")}</p>
            <h2>{t("dashboard.analytics.statusBreakdown")}</h2>
          </div>
          {loadingAnalytics ? <div className="seller-empty">{t("dashboard.analytics.loadingReport")}</div> : <StatusBars data={analytics?.statusBreakdown ?? []} emptyLabel={t("dashboard.analytics.emptyStatus")} />}
        </article>
        <article className="next-step-panel">
          <div>
            <p className="section-kicker">{t("dashboard.analytics.productKicker")}</p>
            <h2>{t("dashboard.analytics.topProducts")}</h2>
          </div>
          {loadingAnalytics ? (
            <div className="seller-empty">{t("dashboard.analytics.loadingReport")}</div>
          ) : (
            <TopProductsList
              products={analytics?.topSellingProducts ?? []}
              emptyLabel={t("dashboard.analytics.emptyProducts")}
              soldLabel={(count) => t("dashboard.analytics.sold", { count })}
            />
          )}
        </article>
      </section>
    </div>
  );
}
