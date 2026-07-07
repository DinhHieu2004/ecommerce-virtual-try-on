import { useEffect, useMemo, useRef, useState } from "react";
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
        setError("Missing order id.");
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
        setError(err instanceof Error ? err.message : "Unable to load order details.");
      } finally {
        setLoading(false);
      }
    };

    void loadOrder();
  }, [id]);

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
    ? "Hoan tien"
    : order.refundCompleted
      ? "Da hoan tien"
      : !order.completedAt
        ? "Chua du du lieu"
        : refundEligible
          ? "Hoan tien"
          : "Het han hoan tien";
  const orderStatusLabel = order ? getOrderStatusLabel(order.status) : "";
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
            <span className="orders-kicker">Order</span>
            <h1>Order Details</h1>
            <p>Review delivery information, item status, refund options, and product reviews.</p>
          </div>
          <button className="order-detail-btn subtle" onClick={() => navigate("/orders")}>
            Back to Orders
          </button>
        </div>

        {error && <div className="orders-message error">{error}</div>}

        {loading ? (
          <div className="orders-state">Loading order details...</div>
        ) : !order ? (
          <div className="orders-state">Order not found.</div>
        ) : (
          <div className="order-detail-layout">
            <section className="order-detail-main">
              <div className="order-detail-card order-detail-hero">
                <div>
                  <span className="order-card-label">Order ID</span>
                  <strong>#{order.orderId}</strong>
                  <p>{formatDate(order.createdAt)}</p>
                </div>
                <div className="order-detail-hero-stats">
                  <span className="order-status">{orderStatusLabel}</span>
                  {order.paymentStatus ? <span className="order-status muted">Payment: {order.paymentStatus}</span> : null}
                  <strong>{formatCurrency(order.totalPrice)}</strong>
                </div>
              </div>

              <div className="order-detail-card">
                <div className="order-section-title">
                  <h3>Items</h3>
                  <span>{order.items.length} product(s)</span>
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
                              <span>Quantity: {item.quantity}</span>
                              <div className="order-status-chip-row">
                                {returnStatus ? (
                                  <span className={`order-mini-status return ${returnStatus.toLowerCase()}`}>
                                    Refund: {returnStatus}
                                  </span>
                                ) : null}
                                {complaintStatus ? (
                                  <span className={`order-mini-status complaint ${complaintStatus.toLowerCase()}`}>
                                    Complaint: {complaintStatus}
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
                                    setError(confirmError instanceof Error ? confirmError.message : "Unable to confirm delivery.");
                                  }
                                }}
                              >
                                Confirm received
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
                              Complaint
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
                <h3>Delivery</h3>
                <div className="order-info-list">
                  <p>
                    <strong>Recipient</strong>
                    <span>{order.receiverInfoResponse.receiverName}</span>
                  </p>
                  <p>
                    <strong>Phone</strong>
                    <span>{order.receiverInfoResponse.phone}</span>
                  </p>
                  <p>
                    <strong>Address</strong>
                    <span>{receiverAddress}</span>
                  </p>
                </div>
              </div>

              <div className="order-detail-card">
                <h3>Summary</h3>
                <div className="order-info-list">
                  <p>
                    <strong>Status</strong>
                    <span>{orderStatusLabel}</span>
                  </p>
                  <p>
                    <strong>Subtotal</strong>
                    <span>{formatCurrency(order.totalAmount)}</span>
                  </p>
                  <p>
                    <strong>Total</strong>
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
