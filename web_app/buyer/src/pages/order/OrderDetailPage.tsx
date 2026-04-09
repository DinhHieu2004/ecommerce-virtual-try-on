import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Header } from "../../features/header/Header";
import { orderApi } from "../../features/order/api/orderApi";
import type { OrderResponse } from "../../features/order/types";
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

export const OrderDetailPage = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
        const data = await orderApi.getDetailOrder(id);
        setOrder(data);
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
                  <span className="order-status">{order.status}</span>
                </div>
              </div>

              <div className="order-detail-card">
                <h3>Items</h3>
                <div className="order-detail-items">
                  {order.items.map((item) => (
                    <button
                      key={item.orderItemId}
                      className="order-detail-item"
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
                      </div>
                    </button>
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
                  <p><strong>Status:</strong> {order.status}</p>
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
