import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Header } from "../../features/header/Header";
import { orderApi } from "../../features/order/api/orderApi";
import { getOrderStatusLabel } from "../../features/order/status";
import type { ComplaintResponse, OrderResponse, ReturnRequestResponse } from "../../features/order/types";
import { OrderItemReviewPanel } from "../../features/review/components/OrderItemReviewPanel";
import "./OrdersPage.css";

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

export const OrderDetailPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [returnRequests, setReturnRequests] = useState<ReturnRequestResponse[]>([]);
  const [complaints, setComplaints] = useState<ComplaintResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const loadOrder = async () => {
      if (!id) {
        setError(t("orderDetail.missingId"));
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const [data, myReturnRequests, myComplaints] = await Promise.all([
          orderApi.getDetailOrder(id),
          orderApi.getMyReturnRequests(),
          orderApi.getMyComplaints(),
        ]);
        setOrder(data);
        setReturnRequests(myReturnRequests);
        setComplaints(myComplaints);
      } catch (err) {
        setError(err instanceof Error ? err.message : t("orderDetail.loadError"));
      } finally {
        setLoading(false);
      }
    };

    void loadOrder();
  }, [id, t]);

  const receiverAddress = useMemo(() => {
    if (!order?.receiverInfoResponse) {
      return "";
    }

    const receiver = order.receiverInfoResponse;
    return [receiver.detail, receiver.ward, receiver.district, receiver.city].filter(Boolean).join(", ");
  }, [order]);

  const completedOrder = order?.status === "COMPLETED";
  const refundEligible =
    completedOrder &&
    !order.refundCompleted &&
    Boolean(order.completedAt) &&
    Date.now() - new Date(order.completedAt || "").getTime() <= RETURN_WINDOW_MS;
  const refundButtonLabel = !order
    ? t("ordersPage.refund")
    : order.refundCompleted
      ? t("ordersPage.refunded")
      : !order.completedAt
        ? t("ordersPage.missingRefundData")
        : refundEligible
          ? t("ordersPage.refund")
          : t("ordersPage.refundExpired");
  const orderStatusLabel = order ? getOrderStatusLabel(order.status, t) : "";
  const returnStatusByItemId = useMemo(
    () => Object.fromEntries(returnRequests.map((item) => [item.orderItemId, item.status])),
    [returnRequests],
  );
  const complaintStatusByKey = useMemo(
    () => Object.fromEntries(complaints.map((item) => [item.orderItemId || item.orderId, item.status])),
    [complaints],
  );

  useEffect(() => {
    const reviewOrderItemId = (location.state as { reviewOrderItemId?: string } | null)?.reviewOrderItemId;
    if (!reviewOrderItemId || !order) {
      return;
    }

    const target = itemRefs.current[reviewOrderItemId];
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      target.classList.add("order-detail-item-highlight");
      window.setTimeout(() => target.classList.remove("order-detail-item-highlight"), 2200);
    }
  }, [location.state, order]);

  return (
    <div className="orders-page">
      <Header />
      <div className="orders-shell">
        <div className="orders-heading">
          <div>
            <span className="orders-kicker">{t("ordersPage.order")}</span>
            <h1>{t("orderDetail.title")}</h1>
            <p>{t("orderDetail.subtitle")}</p>
          </div>
          <button className="order-detail-btn subtle" onClick={() => navigate("/orders")}>
            {t("orderDetail.back")}
          </button>
        </div>

        {error && <div className="orders-message error">{error}</div>}

        {loading ? (
          <div className="orders-state">{t("orderDetail.loading")}</div>
        ) : !order ? (
          <div className="orders-state">{t("orderDetail.notFound")}</div>
        ) : (
          <div className="order-detail-layout">
            <section className="order-detail-main">
              <div className="order-detail-card order-detail-hero">
                <div>
                  <span className="order-card-label">{t("orderDetail.orderId")}</span>
                  <strong>#{order.orderId}</strong>
                  <p>{formatDate(order.createdAt)}</p>
                </div>
                <div className="order-detail-hero-stats">
                  <span className="order-status">{orderStatusLabel}</span>
                  {order.paymentStatus ? <span className="order-status muted">{t("ordersPage.payment", { status: order.paymentStatus })}</span> : null}
                  <strong>{formatCurrency(order.totalPrice)}</strong>
                </div>
              </div>

              <div className="order-detail-card">
                <div className="order-section-title">
                  <h3>{t("orderDetail.items")}</h3>
                  <span>{t("orderDetail.productCount", { count: order.items.length })}</span>
                </div>
                <div className="order-detail-items">
                  {order.items.map((item) => {
                    const returnStatus = returnStatusByItemId[item.orderItemId];
                    const complaintStatus = complaintStatusByKey[item.orderItemId] || complaintStatusByKey[order.orderId];
                    const originalLinePrice = item.unitPrice * item.quantity;

                    return (
                      <div
                        key={item.orderItemId}
                        ref={(node) => {
                          itemRefs.current[item.orderItemId] = node;
                        }}
                        className="order-detail-item-group"
                      >
                        <div className="order-detail-item">
                          <button
                            className="order-detail-product"
                            type="button"
                            onClick={() => navigate(`/product/${item.productId}`)}
                          >
                            <img src={item.productImage} alt={item.productName} />
                            <div className="order-detail-item-info">
                              <strong>{item.productName}</strong>
                              <span>{item.variantInfo || item.skuCode}</span>
                              <span>{t("orderDetail.quantity", { count: item.quantity })}</span>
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

                          <div className="order-detail-price">
                            {item.discountAmount > 0 ? (
                              <>
                                <span className="order-old-price">{formatCurrency(originalLinePrice)}</span>
                                <span className="order-discount">-{formatCurrency(item.discountAmount)}</span>
                              </>
                            ) : null}
                            <strong>{formatCurrency(item.finalPrice || item.subtotal || item.unitPrice)}</strong>
                          </div>

                          <div className="order-detail-item-actions">
                            {completedOrder ? (
                              <button
                                type="button"
                                className="order-review-btn secondary"
                                disabled={!refundEligible}
                                title={refundButtonLabel}
                                onClick={() => {
                                  if (!refundEligible) {
                                    return;
                                  }

                                  navigate(`/orders/${order.orderId}/refund/${item.orderItemId}`);
                                }}
                              >
                                {refundButtonLabel}
                              </button>
                            ) : null}
                            {order.status === "SHIPPING" ? (
                              <button
                                type="button"
                                className="order-review-btn secondary"
                                onClick={async () => {
                                  try {
                                    const updated = await orderApi.confirmDelivered(order.orderId);
                                    setOrder(updated);
                                  } catch (confirmError) {
                                    setError(confirmError instanceof Error ? confirmError.message : t("ordersPage.confirmDeliveryError"));
                                  }
                                }}
                              >
                                {t("ordersPage.confirmReceived")}
                              </button>
                            ) : null}
                            <button
                              type="button"
                              className="order-review-btn secondary"
                              onClick={() => {
                                navigate("/complaints", {
                                  state: {
                                    orderId: order.orderId,
                                    orderItemId: item.orderItemId,
                                  },
                                });
                              }}
                            >
                              {t("ordersPage.complaint")}
                            </button>
                          </div>
                        </div>

                        <OrderItemReviewPanel
                          orderItemId={item.orderItemId}
                          orderStatus={order.status}
                          productId={item.productId}
                          productName={item.productName}
                          productImage={item.productImage}
                          shopId={item.shopId}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            <aside className="order-detail-side">
              <div className="order-detail-card">
                <h3>{t("orderDetail.delivery")}</h3>
                <div className="order-info-list">
                  <p>
                    <strong>{t("orderDetail.recipient")}</strong>
                    <span>{order.receiverInfoResponse.receiverName}</span>
                  </p>
                  <p>
                    <strong>{t("orderDetail.phone")}</strong>
                    <span>{order.receiverInfoResponse.phone}</span>
                  </p>
                  <p>
                    <strong>{t("orderDetail.address")}</strong>
                    <span>{receiverAddress}</span>
                  </p>
                </div>
              </div>

              <div className="order-detail-card">
                <h3>{t("orderDetail.summary")}</h3>
                <div className="order-info-list">
                  <p>
                    <strong>{t("orderDetail.status")}</strong>
                    <span>{orderStatusLabel}</span>
                  </p>
                  <p>
                    <strong>{t("orderDetail.subtotal")}</strong>
                    <span>{formatCurrency(order.totalAmount)}</span>
                  </p>
                  <p>
                    <strong>{t("orderDetail.total")}</strong>
                    <span>{formatCurrency(order.totalPrice)}</span>
                  </p>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
};
