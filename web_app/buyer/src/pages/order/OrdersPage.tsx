import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "../../features/header/Header";
import { orderApi } from "../../features/order/api/orderApi";
import type { OrderSummaryResponse } from "../../features/order/types";
import "./OrdersPage.css";

type OrderTab = {
  key: string;
  label: string;
  status?: string;
};

const ORDER_TABS: OrderTab[] = [
  { key: "ALL", label: "All" },
  { key: "COMPLETED", label: "Completed", status: "COMPLETED" },
  { key: "REJECTED", label: "Failed", status: "REJECTED" },
  { key: "REFUNDED", label: "Refund / Return", status: "REFUNDED" },
  { key: "CANCELLED", label: "Cancelled", status: "CANCELLED" },
  { key: "SHIPPING", label: "Shipping", status: "SHIPPING" },
];

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(value || 0);

const formatDate = (value: string) =>
  new Date(value).toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

export const OrdersPage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<string>("ALL");
  const [orders, setOrders] = useState<OrderSummaryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const selectedTab = useMemo(
    () => ORDER_TABS.find((tab) => tab.key === activeTab) || ORDER_TABS[0],
    [activeTab]
  );

  useEffect(() => {
    const loadOrders = async () => {
      try {
        setLoading(true);
        setError(null);

        const data = selectedTab.status
          ? await orderApi.getMySummaryOrderByStatus(selectedTab.status)
          : await orderApi.getMySummaryOrder();

        setOrders(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load orders.");
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, [selectedTab]);

  return (
    <div className="orders-page">
      <Header />
      <div className="orders-shell">
        <div className="orders-heading">
          <div>
            <h1>My Orders</h1>
            <p>Track all of your orders and open each one for full details.</p>
          </div>
        </div>

        <div className="orders-tabs">
          {ORDER_TABS.map((tab) => (
            <button
              key={tab.key}
              className={`orders-tab ${activeTab === tab.key ? "active" : ""}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && <div className="orders-message error">{error}</div>}

        {loading ? (
          <div className="orders-state">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="orders-state">No orders found in this tab.</div>
        ) : (
          <div className="orders-list">
            {orders.map((order) => {
              const previewItems = order.items.slice(0, 2);
              const remaining = order.items.length - previewItems.length;

              return (
                <article key={order.orderId} className="order-card">
                  <div className="order-card-top">
                    <div>
                      <strong>#{order.orderId}</strong>
                      <p>{formatDate(order.createdAt)}</p>
                    </div>
                    <span className="order-status">{order.status}</span>
                  </div>

                  <div className="order-preview-list">
                    {previewItems.map((item) => (
                      <button
                        key={`${order.orderId}-${item.productId}-${item.variantInfo}`}
                        className="order-preview-item"
                        onClick={() => navigate(`/product/${item.productId}`)}
                      >
                        <img src={item.productImage} alt={item.productName} />
                        <div>
                          <strong>{item.productName}</strong>
                          <span>{item.quantity} x {formatCurrency(item.finalPrice || 0)}</span>
                          {item.finalPrice > 0 ? (
                            <span style={{ color: "#b91c1c", fontSize: "12px" }}>
                              Final promotional price applied
                            </span>
                          ) : null}
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="order-card-bottom">
                    <div>
                      <p>{order.items.length} item(s){remaining > 0 ? `, +${remaining} more` : ""}</p>
                      <strong>{formatCurrency(order.totalPrice)}</strong>
                    </div>
                    <button
                      className="order-detail-btn"
                      onClick={() => navigate(`/orders/${order.orderId}`)}
                    >
                      View Details
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
