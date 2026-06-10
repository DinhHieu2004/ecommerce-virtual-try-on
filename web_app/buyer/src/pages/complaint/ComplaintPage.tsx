import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Header } from "../../features/header/Header";
import { orderApi } from "../../features/order/api/orderApi";
import { getOrderStatusLabel } from "../../features/order/status";
import type { ComplaintCreateRequest, ComplaintResponse, OrderSummaryResponse } from "../../features/order/types";
import "./ComplaintPage.css";

const COMPLAINT_STATUS_LABELS: Record<string, string> = {
  OPEN: "Đã gửi",
  INVESTIGATING: "Đang xử lý",
  RESOLVED: "Đã phản hồi",
  REJECTED: "Từ chối",
};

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
        setError(loadError instanceof Error ? loadError.message : "Không thể tải danh sách đơn hàng.");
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

  const selectedItemShopName = selectedItem?.shopName || selectedItem?.shopId || "Chưa chọn";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedOrderId) {
      setError("Vui lòng chọn đơn hàng.");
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
      setMessage("Đã gửi khiếu nại. Admin sẽ phản hồi trên trang này khi xử lý xong.");
      setSubject("");
      setReason("");
      setDetails("");
      setRequestRefund(false);
      setEvidenceFiles([]);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Không thể gửi khiếu nại.");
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
            <h1>Khiếu nại</h1>
            <p>Gửi khiếu nại trực tiếp tới admin sàn. Chat chỉ là kênh phụ nếu cần trao đổi thêm.</p>
          </div>
          <button className="complaint-back-btn" onClick={() => navigate("/orders")}>
            Đơn hàng của tôi
          </button>
        </div>

        {error ? <div className="complaint-message error">{error}</div> : null}
        {message ? <div className="complaint-message success">{message}</div> : null}

        {loading ? (
          <div className="complaint-state">Đang tải đơn hàng...</div>
        ) : (
          <div className="complaint-layout">
            <section className="complaint-card">
              <h3>Chọn đơn hàng</h3>
              <div className="complaint-order-list">
                {orders.map((order) => (
                  <button
                    key={order.orderId}
                    className={`complaint-order-card ${selectedOrderId === order.orderId ? "selected" : ""}`}
                    onClick={() => setSelectedOrderId(order.orderId)}
                    type="button"
                  >
                    <div>
                      <strong>#{order.orderId}</strong>
                      <p>{getOrderStatusLabel(order.status)}</p>
                    </div>
                    <span>{order.items.length} sản phẩm</span>
                  </button>
                ))}
              </div>
            </section>

            <form className="complaint-card complaint-form" onSubmit={handleSubmit}>
              <div className="complaint-chat-row">
                <div>
                  <strong>Ngữ cảnh khiếu nại</strong>
                  <p>
                    {selectedItemShopName}
                    {selectedItem ? ` · ${selectedItem.productName}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  className="complaint-chat-btn"
                  onClick={() => navigate("/orders")}
                >
                  Quay lại đơn hàng
                </button>
              </div>

              <div className="complaint-grid">
                <label>
                  <span>Chọn sản phẩm trong đơn</span>
                  <select value={selectedOrderItemId} onChange={(event) => setSelectedOrderItemId(event.target.value)}>
                    {selectedOrder?.items.map((item) => (
                      <option key={item.orderItemId} value={item.orderItemId}>
                        {item.productName} - {item.variantInfo}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>Yêu cầu hoàn tiền</span>
                  <div className="complaint-switch">
                    <input
                      type="checkbox"
                      checked={requestRefund}
                      onChange={(event) => setRequestRefund(event.target.checked)}
                    />
                    <span>Gửi kèm yêu cầu hoàn tiền nếu cần</span>
                  </div>
                </label>
              </div>

              <label>
                <span>Tiêu đề khiếu nại</span>
                <input value={subject} onChange={(event) => setSubject(event.target.value)} required />
              </label>

              <label>
                <span>Lý do khiếu nại</span>
                <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={4} required />
              </label>

              <label>
                <span>Chi tiết</span>
                <textarea value={details} onChange={(event) => setDetails(event.target.value)} rows={4} />
              </label>

              <label>
                <span>Ảnh bằng chứng</span>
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

              <button type="submit" className="complaint-submit-btn" disabled={submitting || !selectedOrderId}>
                {submitting ? "Đang gửi..." : "Gửi khiếu nại"}
              </button>
            </form>
          </div>
        )}

        <section className="complaint-card complaint-history">
          <h3>Khiếu nại của tôi</h3>
          {complaints.length === 0 ? (
            <div className="complaint-state">Chưa có khiếu nại nào.</div>
          ) : (
            <div className="complaint-history-list">
              {complaints.map((complaint) => (
                <article key={complaint.complaintId} className="complaint-history-item">
                  <div className="complaint-history-top">
                    <div>
                      <strong>#{complaint.complaintId}</strong>
                      <p>Order: {complaint.orderId}</p>
                    </div>
                    <span className={`complaint-history-status ${complaint.status.toLowerCase()}`}>
                      {COMPLAINT_STATUS_LABELS[complaint.status] ?? complaint.status}
                    </span>
                  </div>
                  <p><strong>Tiêu đề:</strong> {complaint.subject}</p>
                  <p><strong>Lý do:</strong> {complaint.reason}</p>
                  {complaint.resolutionNote ? (
                    <div className="complaint-resolution">
                      <strong>Phản hồi admin:</strong>
                      <p>{complaint.resolutionNote}</p>
                    </div>
                  ) : (
                    <p className="complaint-empty-note">Chưa có phản hồi từ admin.</p>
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
