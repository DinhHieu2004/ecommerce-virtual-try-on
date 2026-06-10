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

    loadOrder();
  }, [id]);

  const receiverAddress = useMemo(() => {
    if (!order?.receiverInfoResponse) {
      return "";
    }

    const receiver = order.receiverInfoResponse;
    return [receiver.detail, receiver.ward, receiver.district, receiver.city]
      .filter(Boolean)
      .join(", ");
  }, [order]);

  const getOriginalLinePrice = (unitPrice: number, quantity: number) => unitPrice * quantity;
  const completedOrder = order?.status === "COMPLETED";
  const refundEligible =
    completedOrder &&
    !order.refundCompleted &&
    Boolean(order.completedAt) &&
    Date.now() - new Date(order.completedAt || "").getTime() <= RETURN_WINDOW_MS;
  const refundButtonLabel = !order
    ? "Hoàn tiền"
    : order.refundCompleted
      ? "Đã hoàn tiền"
      : !order.completedAt
        ? "Chưa đủ dữ liệu"
        : refundEligible
          ? "Hoàn tiền"
          : "Hết hạn hoàn tiền";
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
            <h1>Order Details</h1>
            <p>Review shipping information and every item in this order.</p>
          </div>
          <button className="order-detail-btn" onClick={() => navigate("/orders")}>Back to Orders</button>
        </div>

        {error && <div className="orders-message error">{error}</div>}

        {loading ? (
          <div className="orders-state">Loading order details...</div>
        ) : !order ? (
          <div className="orders-state">Order not found.</div>
        ) : (
          <div className="order-detail-layout">
            <section className="order-detail-main">
              <div className="order-detail-card">
                <div className="order-card-top">
                  <div>
                    <strong>#{order.orderId}</strong>
                    <p>{formatDate(order.createdAt)}</p>
                  </div>
                    <span className="order-status">{orderStatusLabel}</span>
                </div>
              </div>

              <div className="order-detail-card">
                <h3>Items</h3>
                <div className="order-detail-items">
                  {order.items.map((item) => (
                    <div
                      key={item.orderItemId}
                      ref={(node) => {
                        itemRefs.current[item.orderItemId] = node;
                      }}
                      className="order-detail-item-group"
                    >
                      {returnStatusByItemId[item.orderItemId] ? (
                        <div className={`order-mini-status return ${returnStatusByItemId[item.orderItemId]!.toLowerCase()}`}>
                          Hoàn tiền: {returnStatusByItemId[item.orderItemId]}
                        </div>
                      ) : null}
                      {complaintStatusByKey[item.orderItemId] || complaintStatusByKey[order.orderId] ? (
                        <div className={`order-mini-status complaint ${(complaintStatusByKey[item.orderItemId] || complaintStatusByKey[order.orderId])!.toLowerCase()}`}>
                          Khiếu nại: {complaintStatusByKey[item.orderItemId] || complaintStatusByKey[order.orderId]}
                        </div>
                      ) : null}
                      <div
                        className="order-detail-item"
                        role="button"
                        tabIndex={0}
                        onClick={() => navigate(`/product/${item.productId}`)}
                      >
                        <img src={item.productImage} alt={item.productName} />
                        <div className="order-detail-item-info">
                          <strong>{item.productName}</strong>
                          <span>Variant: {item.variantInfo || item.skuCode}</span>
                          <span>Quantity: {item.quantity}</span>
                          {item.discountAmount > 0 ? (
                            <>
                              <span
                                style={{
                                  color: "#9ca3af",
                                  textDecoration: "line-through",
                                }}
                              >
                                Original: {formatCurrency(getOriginalLinePrice(item.unitPrice, item.quantity))}
                              </span>
                              <span>Discount: -{formatCurrency(item.discountAmount)}</span>
                              <span>Price: {formatCurrency(item.finalPrice)}</span>
                            </>
                          ) : (
                            <span>Price: {formatCurrency(item.finalPrice || item.subtotal || item.unitPrice)}</span>
                          )}
                          {completedOrder ? (
                          <button
                            type="button"
                            className="order-review-btn secondary refund-inline-btn"
                            disabled={!refundEligible}
                              title={refundButtonLabel}
                              onClick={(event) => {
                                event.stopPropagation();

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
                              className="order-review-btn secondary refund-inline-btn"
                              onClick={async (event) => {
                                event.stopPropagation();

                                try {
                                  const updated = await orderApi.confirmDelivered(order.orderId);
                                  setOrder(updated);
                                } catch (confirmError) {
                                  setError(confirmError instanceof Error ? confirmError.message : "Unable to confirm delivery.");
                                }
                              }}
                            >
                              Xác nhận đã nhận hàng
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="order-review-btn secondary refund-inline-btn"
                            onClick={(event) => {
                              event.stopPropagation();
                              navigate("/complaints", {
                                state: {
                                  orderId: order.orderId,
                                  orderItemId: item.orderItemId,
                                },
                              });
                            }}
                          >
                            Khiếu nại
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
                  ))}
                </div>
              </div>
            </section>

            <aside className="order-detail-side">
              <div className="order-detail-card">
                <h3>Delivery</h3>
                <div className="order-info-list">
                  <p><strong>Recipient:</strong> {order.receiverInfoResponse.receiverName}</p>
                  <p><strong>Phone:</strong> {order.receiverInfoResponse.phone}</p>
                  <p><strong>Address:</strong> {receiverAddress}</p>
                </div>
              </div>

              <div className="order-detail-card">
                <h3>Summary</h3>
                <div className="order-info-list">
                  <p><strong>Status:</strong> {orderStatusLabel}</p>
                  <p><strong>Total:</strong> {formatCurrency(order.totalPrice)}</p>
                  <p><strong>Subtotal:</strong> {formatCurrency(order.totalAmount)}</p>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
};
