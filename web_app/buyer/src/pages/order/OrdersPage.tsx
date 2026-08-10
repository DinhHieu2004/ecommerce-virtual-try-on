import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { Header } from "../../features/header/Header";
import { getOrderStatusLabel } from "../../features/order/status";
import { orderApi } from "../../features/order/api/orderApi";
import type { ComplaintResponse, OrderSummaryResponse, ReturnRequestResponse } from "../../features/order/types";
import { reviewApi } from "../../features/review/api";
import { paymentApi } from "../../features/payment/api/paymentApi";
import "./OrdersPage.css";

type OrderTab = {
  key: string;
  labelKey: string;
  status?: string;
};

const ORDER_TABS: OrderTab[] = [
  { key: "ALL", labelKey: "ordersPage.tabs.all" },
  { key: "COMPLETED", labelKey: "ordersPage.tabs.completed", status: "COMPLETED" },
  { key: "REJECTED", labelKey: "ordersPage.tabs.failed", status: "REJECTED" },
  { key: "REFUNDED", labelKey: "ordersPage.tabs.refunded", status: "REFUNDED" },
  { key: "CANCELLED", labelKey: "ordersPage.tabs.cancelled", status: "CANCELLED" },
  { key: "SHIPPING", labelKey: "ordersPage.tabs.shipping", status: "SHIPPING" },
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

const RETURN_WINDOW_DAYS = 15;
const RETURN_WINDOW_MS = RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000;

const isRefundEligible = (order: OrderSummaryResponse) => {
  if (order.status !== "COMPLETED" || order.refundCompleted || !order.completedAt) {
    return false;
  }

  return Date.now() - new Date(order.completedAt).getTime() <= RETURN_WINDOW_MS;
};

const getRefundButtonKey = (order: OrderSummaryResponse) => {
  if (order.refundCompleted) {
    return "ordersPage.refunded";
  }

  if (!order.completedAt) {
    return "ordersPage.missingRefundData";
  }

  return isRefundEligible(order) ? "ordersPage.refund" : "ordersPage.refundExpired";
};

export const OrdersPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const routeMessage = (location.state as { message?: string } | null)?.message || null;
  const [activeTab, setActiveTab] = useState<string>("ALL");
  const [orders, setOrders] = useState<OrderSummaryResponse[]>([]);
  const [reviewedItemIds, setReviewedItemIds] = useState<Record<string, boolean>>({});
  const [returnRequests, setReturnRequests] = useState<ReturnRequestResponse[]>([]);
  const [complaints, setComplaints] = useState<ComplaintResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const selectedTab = useMemo(
    () => ORDER_TABS.find((tab) => tab.key === activeTab) || ORDER_TABS[0],
    [activeTab],
  );

  const returnStatusByItemId = useMemo(
    () => Object.fromEntries(returnRequests.map((item) => [item.orderItemId, item.status])),
    [returnRequests],
  );

  const complaintStatusByKey = useMemo(
    () => Object.fromEntries(complaints.map((item) => [item.orderItemId || item.orderId, item.status])),
    [complaints],
  );

  useEffect(() => {
    const syncPaymentReturn = async () => {
      const searchParams = new URLSearchParams(location.search);
      const paymentId = searchParams.get("paymentId");
      const responseCode = searchParams.get("vnp_ResponseCode");

      if (!paymentId || !responseCode) {
        return;
      }

      const params: Record<string, string> = {};
      searchParams.forEach((value, key) => {
        if (key.startsWith("vnp_")) {
          params[key] = value;
        }
      });

      try {
        const payment = await paymentApi.confirmVnpayReturn(paymentId, params);
        if (payment.paymentStatus !== "PAID") {
          setError(t("ordersPage.paymentFinalizeError"));
          return;
        }
        const successParams = new URLSearchParams({
          type: "payment",
          orderId: payment.orderId,
        });
        navigate(`/order/success?${successParams.toString()}`, { replace: true });
      } catch (err) {
        setError(err instanceof Error ? err.message : t("ordersPage.paymentFinalizeError"));
        return;
      }

    };

    void syncPaymentReturn();
  }, [location.search, navigate, t]);

  useEffect(() => {
    const loadOrders = async () => {
      try {
        setLoading(true);
        setError(null);
        setReviewedItemIds({});

        const data = selectedTab.status
          ? await orderApi.getMySummaryOrderByStatus(selectedTab.status)
          : await orderApi.getMySummaryOrder();

        setOrders(data);
        const [myReturnRequests, myComplaints] = await Promise.all([
          orderApi.getMyReturnRequests(),
          orderApi.getMyComplaints(),
        ]);
        setReturnRequests(myReturnRequests);
        setComplaints(myComplaints);
      } catch (err) {
        setError(err instanceof Error ? err.message : t("ordersPage.loadError"));
      } finally {
        setLoading(false);
      }
    };

    void loadOrders();
  }, [selectedTab, t]);

  useEffect(() => {
    const loadReviewedItems = async () => {
      if (selectedTab.status !== "COMPLETED" || orders.length === 0) {
        return;
      }

      const itemIds = orders.flatMap((order) => order.items.map((item) => item.orderItemId));
      const uniqueIds = Array.from(new Set(itemIds)).filter(Boolean);

      if (uniqueIds.length === 0) {
        return;
      }

      const results = await Promise.all(
        uniqueIds.map(async (orderItemId) => {
          const review = await reviewApi.getMyReviewByOrderItem(orderItemId);
          return [orderItemId, Boolean(review)] as const;
        }),
      );

      setReviewedItemIds((current) => ({
        ...current,
        ...Object.fromEntries(results),
      }));
    };

    void loadReviewedItems();
  }, [orders, selectedTab.status]);

  return (
    <div className="orders-page">
      <Header />
      <div className="orders-shell">
        <div className="orders-heading">
          <div>
            <span className="orders-kicker">{t("ordersPage.kicker")}</span>
            <h1>{t("orders.title")}</h1>
            <p>{t("ordersPage.subtitle")}</p>
          </div>
          <button className="order-detail-btn subtle" onClick={() => navigate("/complaints")}>
            {t("ordersPage.complaints")}
          </button>
        </div>

        <div className="orders-tabs" aria-label={t("ordersPage.filtersLabel")}>
          {ORDER_TABS.map((tab) => (
            <button
              key={tab.key}
              className={`orders-tab ${activeTab === tab.key ? "active" : ""}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {t(tab.labelKey)}
            </button>
          ))}
        </div>

        {routeMessage && <div className="orders-message success">{routeMessage}</div>}
        {error && <div className="orders-message error">{error}</div>}

        {loading ? (
          <div className="orders-state">{t("ordersPage.loading")}</div>
        ) : orders.length === 0 ? (
          <div className="orders-state">{t("ordersPage.empty")}</div>
        ) : (
          <div className="orders-list">
            {orders.map((order) => {
              const previewItems = order.items.slice(0, 2);
              const remaining = order.items.length - previewItems.length;
              const completedOrder = order.status === "COMPLETED";
              const refundEligible = isRefundEligible(order);
              const canPayNow = Boolean(
                order.paymentUrl &&
                  (order.status === "PENDING" || order.status === "CONFIRMED") &&
                  order.paymentStatus &&
                  order.paymentStatus !== "PAID",
              );
              const firstUnreviewedItem = order.items.find((item) => !reviewedItemIds[item.orderItemId]);
              const allOrderItemsReviewed =
                completedOrder &&
                order.items.length > 0 &&
                order.items.every((item) => reviewedItemIds[item.orderItemId]);

              const openOrderDetail = (orderItemId?: string) => {
                navigate(`/orders/${order.orderId}`, {
                  state: orderItemId ? { reviewOrderItemId: orderItemId } : undefined,
                });
              };

              return (
                <article key={order.orderId} className="order-card">
                  <div className="order-card-top">
                    <div>
                      <span className="order-card-label">{t("ordersPage.order")}</span>
                      <strong>#{order.orderId}</strong>
                      <p>{formatDate(order.createdAt)}</p>
                    </div>
                    <span className="order-status">{getOrderStatusLabel(order.status, t)}</span>
                  </div>

                  <div className="order-card-meta">
                    <span>{t("ordersPage.itemCount", { count: order.items.length })}</span>
                    {order.paymentMethod ? <span>{order.paymentMethod}</span> : null}
                    {order.paymentStatus ? <span>{t("ordersPage.payment", { status: order.paymentStatus })}</span> : null}
                  </div>

                  <div className="order-preview-list">
                    {previewItems.map((item) => {
                      const isReviewed = Boolean(reviewedItemIds[item.orderItemId]);
                      const returnStatus = returnStatusByItemId[item.orderItemId];
                      const complaintStatus = complaintStatusByKey[item.orderItemId] || complaintStatusByKey[order.orderId];

                      return (
                        <div key={`${order.orderId}-${item.orderItemId}`} className="order-preview-item">
                          <button
                            className="order-preview-item-main"
                            onClick={() => navigate(`/product/${item.productId}`)}
                          >
                            <img src={item.productImage} alt={item.productName} />
                            <div>
                              <strong>{item.productName}</strong>
                              <span>
                                {item.quantity} x {formatCurrency(item.finalPrice || 0)}
                              </span>
                              {item.finalPrice > 0 ? (
                                <span className="order-price-note">{t("ordersPage.promotionApplied")}</span>
                              ) : null}
                              <div className="order-status-chip-row">
                                {returnStatus ? (
                                  <span className={`order-mini-status return ${returnStatus.toLowerCase()}`}>
                                    {t("ordersPage.refundStatus", { status: returnStatus })}
                                  </span>
                                ) : null}
                                {complaintStatus ? (
                                  <span className={`order-mini-status complaint ${complaintStatus.toLowerCase()}`}>
                                    {t("ordersPage.complaintStatus", { status: complaintStatus })}
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </button>

                          {completedOrder ? (
                            <button
                              className={`order-review-btn ${isReviewed ? "reviewed" : ""}`}
                              disabled={isReviewed}
                              onClick={() => {
                                if (!isReviewed) {
                                  openOrderDetail(item.orderItemId);
                                }
                              }}
                            >
                              {isReviewed ? t("review.reviewed") : t("ordersPage.review")}
                            </button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>

                  <div className="order-card-bottom">
                    <div>
                      <p>{remaining > 0 ? t("ordersPage.moreItems", { count: remaining }) : t("ordersPage.orderTotal")}</p>
                      <strong>{formatCurrency(order.totalPrice)}</strong>
                    </div>
                    <div className="order-card-actions">
                      <button className="order-detail-btn" onClick={() => navigate(`/orders/${order.orderId}`)}>
                        {t("orders.view")}
                      </button>
                      {canPayNow ? (
                        <button
                          className="order-review-btn secondary"
                          onClick={() => {
                            if (order.paymentUrl) {
                              window.location.href = order.paymentUrl;
                            }
                          }}
                        >
                          {t("ordersPage.payNow")}
                        </button>
                      ) : null}
                      {completedOrder && order.items[0]?.orderItemId ? (
                        <button
                          className="order-review-btn secondary"
                          disabled={!refundEligible}
                          title={t(getRefundButtonKey(order))}
                          onClick={() => {
                            if (!refundEligible) {
                              return;
                            }

                            navigate(`/orders/${order.orderId}/refund/${order.items[0].orderItemId}`);
                          }}
                        >
                          {t(getRefundButtonKey(order))}
                        </button>
                      ) : null}
                      {order.status === "SHIPPING" ? (
                        <button
                          className="order-review-btn secondary"
                          onClick={async () => {
                            try {
                              const updated = await orderApi.confirmDelivered(order.orderId);
                              setOrders((current) =>
                                current.map((item) =>
                                  item.orderId === order.orderId
                                    ? {
                                        ...item,
                                        status: updated.status,
                                        completedAt: updated.completedAt,
                                        refundedAt: updated.refundedAt,
                                        refundCompleted: updated.refundCompleted,
                                      }
                                    : item,
                                ),
                              );
                            } catch (confirmError) {
                              setError(confirmError instanceof Error ? confirmError.message : t("ordersPage.confirmDeliveryError"));
                            }
                          }}
                        >
                          {t("ordersPage.confirmReceived")}
                        </button>
                      ) : null}
                      {completedOrder ? (
                        <button
                          className={`order-review-btn secondary ${allOrderItemsReviewed ? "reviewed" : ""}`}
                          disabled={allOrderItemsReviewed}
                          onClick={() => openOrderDetail(firstUnreviewedItem?.orderItemId ?? previewItems[0]?.orderItemId)}
                        >
                          {allOrderItemsReviewed ? t("review.reviewed") : t("ordersPage.reviewNow")}
                        </button>
                      ) : null}
                    </div>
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
