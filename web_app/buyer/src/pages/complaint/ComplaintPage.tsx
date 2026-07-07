import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Header } from "../../features/header/Header";
import { orderApi } from "../../features/order/api/orderApi";
import { getOrderStatusLabel } from "../../features/order/status";
import type { ComplaintCreateRequest, ComplaintResponse, OrderSummaryResponse } from "../../features/order/types";
import "./ComplaintPage.css";

const COMPLAINT_STATUS_LABELS: Record<string, string> = {
  OPEN: "Submitted",
  INVESTIGATING: "Investigating",
  RESOLVED: "Resolved",
  REJECTED: "Rejected",
};

const formatDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "";

export const ComplaintPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const selectedState = (location.state as { orderId?: string; orderItemId?: string } | null) ?? null;
  const [orders, setOrders] = useState<OrderSummaryResponse[]>([]);
  const [complaints, setComplaints] = useState<ComplaintResponse[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [selectedOrderItemId, setSelectedOrderItemId] = useState("");
  const [subject, setSubject] = useState("");
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [requestRefund, setRequestRefund] = useState(false);
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [orderData, complaintData] = await Promise.all([
          orderApi.getMySummaryOrder(),
          orderApi.getMyComplaints(),
        ]);
        setOrders(orderData);
        setComplaints(complaintData);

        const initialOrder =
          orderData.find((item) => item.orderId === selectedState?.orderId) ||
          orderData.find((item) => item.status === "COMPLETED") ||
          orderData[0];

        if (initialOrder) {
          setSelectedOrderId(initialOrder.orderId);
          const initialItem =
            initialOrder.items.find((item) => item.orderItemId === selectedState?.orderItemId) ||
            initialOrder.items[0];
          setSelectedOrderItemId(initialItem?.orderItemId || "");
        }
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Unable to load orders.");
      } finally {
        setLoading(false);
      }
    };

    void loadData();
  }, [selectedState?.orderId, selectedState?.orderItemId]);

  const selectedOrder = useMemo(
    () => orders.find((item) => item.orderId === selectedOrderId) || null,
    [orders, selectedOrderId],
  );

  const selectedItem = useMemo(
    () => selectedOrder?.items.find((item) => item.orderItemId === selectedOrderItemId) || null,
    [selectedOrder, selectedOrderItemId],
  );

  useEffect(() => {
    if (!selectedOrder) {
      return;
    }

    const matchedItem =
      selectedOrder.items.find((item) => item.orderItemId === selectedState?.orderItemId) ||
      selectedOrder.items[0];
    setSelectedOrderItemId(matchedItem?.orderItemId || "");
  }, [selectedOrder, selectedState?.orderItemId]);

  const selectedItemShopName = selectedItem?.shopName || selectedItem?.shopId || "Not selected";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedOrderId) {
      setError("Please select an order.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setMessage(null);

    try {
      const evidenceUrls = evidenceFiles.length > 0 ? await orderApi.uploadFiles(evidenceFiles) : [];

      const payload: ComplaintCreateRequest = {
        orderId: selectedOrderId,
        orderItemId: selectedOrderItemId || null,
        subject,
        reason,
        details,
        evidenceUrls,
        requestRefund,
      };

      await orderApi.createComplaint(payload);
      const complaintData = await orderApi.getMyComplaints();
      setComplaints(complaintData);
      setMessage("Complaint submitted. Admin will respond here after reviewing it.");
      setSubject("");
      setReason("");
      setDetails("");
      setRequestRefund(false);
      setEvidenceFiles([]);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to submit complaint.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="complaint-page">
      <Header />
      <div className="complaint-shell">
        <div className="complaint-heading">
          <div>
            <span className="complaint-kicker">Support</span>
            <h1>Complaint Center</h1>
            <p>Send order-related issues to marketplace admin and track the response status in one place.</p>
          </div>
          <button className="complaint-back-btn" onClick={() => navigate("/orders")}>
            My Orders
          </button>
        </div>

        {error ? <div className="complaint-message error">{error}</div> : null}
        {message ? <div className="complaint-message success">{message}</div> : null}

        {loading ? (
          <div className="complaint-state">Loading orders...</div>
        ) : (
          <div className="complaint-layout">
            <aside className="complaint-card complaint-picker">
              <div className="complaint-card-title">
                <h3>Select order</h3>
                <span>{orders.length} order(s)</span>
              </div>
              <div className="complaint-order-list">
                {orders.map((order) => {
                  const firstItem = order.items[0];
                  const remainingItems = Math.max(order.items.length - 1, 0);

                  return (
                    <button
                      key={order.orderId}
                      className={`complaint-order-card ${selectedOrderId === order.orderId ? "selected" : ""}`}
                      onClick={() => setSelectedOrderId(order.orderId)}
                      type="button"
                    >
                      {firstItem?.productImage ? (
                        <img src={firstItem.productImage} alt={firstItem.productName} />
                      ) : (
                        <span className="complaint-order-image-placeholder">No image</span>
                      )}
                      <div className="complaint-order-card-body">
                        <div>
                          <strong>#{order.orderId}</strong>
                          <p>{getOrderStatusLabel(order.status)}</p>
                        </div>
                        <div className="complaint-order-product">
                          <span>{firstItem?.productName || "No product information"}</span>
                          {remainingItems > 0 ? <small>+{remainingItems} more item(s)</small> : null}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>

            <form className="complaint-card complaint-form" onSubmit={handleSubmit}>
              <div className="complaint-context">
                <div>
                  <span className="complaint-context-label">Complaint context</span>
                  <strong>{selectedItemShopName}</strong>
                  <p>{selectedItem ? selectedItem.productName : "Select an order item to continue."}</p>
                </div>
                {selectedItem?.productImage ? <img src={selectedItem.productImage} alt={selectedItem.productName} /> : null}
              </div>

              <div className="complaint-grid">
                <label>
                  <span>Order item</span>
                  <select value={selectedOrderItemId} onChange={(event) => setSelectedOrderItemId(event.target.value)}>
                    {selectedOrder?.items.map((item) => (
                      <option key={item.orderItemId} value={item.orderItemId}>
                        {item.productName} - {item.variantInfo}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>Refund request</span>
                  <div className="complaint-switch">
                    <input
                      type="checkbox"
                      checked={requestRefund}
                      onChange={(event) => setRequestRefund(event.target.checked)}
                    />
                    <span>Ask admin to review refund eligibility</span>
                  </div>
                </label>
              </div>

              <label>
                <span>Subject</span>
                <input
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  placeholder="Example: Wrong item delivered"
                  required
                />
              </label>

              <label>
                <span>Reason</span>
                <textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  rows={4}
                  placeholder="Describe the main issue."
                  required
                />
              </label>

              <label>
                <span>Additional details</span>
                <textarea
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  rows={4}
                  placeholder="Add timeline, product condition, seller response, or other context."
                />
              </label>

              <label>
                <span>Evidence images</span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(event) => setEvidenceFiles(Array.from(event.target.files || []))}
                />
              </label>

              {evidenceFiles.length > 0 ? (
                <div className="complaint-evidence-list">
                  {evidenceFiles.map((file) => (
                    <span key={`${file.name}-${file.lastModified}`}>{file.name}</span>
                  ))}
                </div>
              ) : null}

              <div className="complaint-form-actions">
                <button type="button" className="complaint-back-btn" onClick={() => navigate("/orders")}>
                  Cancel
                </button>
                <button type="submit" className="complaint-submit-btn" disabled={submitting || !selectedOrderId}>
                  {submitting ? "Submitting..." : "Submit complaint"}
                </button>
              </div>
            </form>
          </div>
        )}

        <section className="complaint-card complaint-history">
          <div className="complaint-card-title">
            <h3>My complaints</h3>
            <span>{complaints.length} case(s)</span>
          </div>
          {complaints.length === 0 ? (
            <div className="complaint-state inline">No complaints yet.</div>
          ) : (
            <div className="complaint-history-list">
              {complaints.map((complaint) => (
                <article key={complaint.complaintId} className="complaint-history-item">
                  <div className="complaint-history-top">
                    <div>
                      <strong>#{complaint.complaintId}</strong>
                      <p>Order #{complaint.orderId}</p>
                      {complaint.createdAt ? <p>{formatDate(complaint.createdAt)}</p> : null}
                    </div>
                    <span className={`complaint-history-status ${complaint.status.toLowerCase()}`}>
                      {COMPLAINT_STATUS_LABELS[complaint.status] ?? complaint.status}
                    </span>
                  </div>
                  <div className="complaint-history-body">
                    <p>
                      <strong>Subject</strong>
                      <span>{complaint.subject}</span>
                    </p>
                    <p>
                      <strong>Reason</strong>
                      <span>{complaint.reason}</span>
                    </p>
                  </div>
                  {complaint.resolutionNote ? (
                    <div className="complaint-resolution">
                      <strong>Admin response</strong>
                      <p>{complaint.resolutionNote}</p>
                    </div>
                  ) : (
                    <p className="complaint-empty-note">Waiting for admin response.</p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
