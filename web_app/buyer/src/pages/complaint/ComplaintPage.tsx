import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { Header } from "../../features/header/Header";
import { orderApi } from "../../features/order/api/orderApi";
import type { ComplaintCreateRequest, ComplaintResponse, OrderSummaryResponse } from "../../features/order/types";
import "./ComplaintPage.css";

const formatDate = (value: string | null | undefined, language: string) =>
  value
    ? new Date(value).toLocaleString(language === "vi" ? "vi-VN" : "en-US", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "";

export const ComplaintPage = () => {
  const { t, i18n } = useTranslation();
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
        setError(loadError instanceof Error ? loadError.message : t("complaint.loadOrdersError"));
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

  const selectedItemShopName = selectedItem?.shopName || selectedItem?.shopId || t("complaint.notSelected");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedOrderId) {
      setError(t("complaint.selectOrderError"));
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
      setMessage(t("complaint.submitted"));
      setSubject("");
      setReason("");
      setDetails("");
      setRequestRefund(false);
      setEvidenceFiles([]);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t("complaint.submitError"));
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
            <span className="complaint-kicker">{t("complaint.kicker")}</span>
            <h1>{t("complaint.centerTitle")}</h1>
            <p>{t("complaint.centerDescription")}</p>
          </div>
          <button className="complaint-back-btn" onClick={() => navigate("/orders")}>
            {t("complaint.myOrders")}
          </button>
        </div>

        {error ? <div className="complaint-message error">{error}</div> : null}
        {message ? <div className="complaint-message success">{message}</div> : null}

        {loading ? (
          <div className="complaint-state">{t("complaint.loadingOrders")}</div>
        ) : (
          <div className="complaint-layout">
            <aside className="complaint-card complaint-picker">
              <div className="complaint-card-title">
                <h3>{t("complaint.selectOrder")}</h3>
                <span>{t("complaint.orderCount", { count: orders.length })}</span>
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
                        <span className="complaint-order-image-placeholder">{t("complaint.noImage")}</span>
                      )}
                      <div className="complaint-order-card-body">
                        <div>
                          <strong>#{order.orderId}</strong>
                          <p>{t(`order.status.${order.status}`, order.status)}</p>
                        </div>
                        <div className="complaint-order-product">
                          <span>{firstItem?.productName || t("complaint.noProductInfo")}</span>
                          {remainingItems > 0 ? <small>{t("complaint.moreItems", { count: remainingItems })}</small> : null}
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
                  <span className="complaint-context-label">{t("complaint.context")}</span>
                  <strong>{selectedItemShopName}</strong>
                  <p>{selectedItem ? selectedItem.productName : t("complaint.selectItemPrompt")}</p>
                </div>
                {selectedItem?.productImage ? <img src={selectedItem.productImage} alt={selectedItem.productName} /> : null}
              </div>

              <div className="complaint-grid">
                <label>
                  <span>{t("complaint.orderItem")}</span>
                  <select value={selectedOrderItemId} onChange={(event) => setSelectedOrderItemId(event.target.value)}>
                    {selectedOrder?.items.map((item) => (
                      <option key={item.orderItemId} value={item.orderItemId}>
                        {item.productName} - {item.variantInfo}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>{t("complaint.refundRequest")}</span>
                  <div className="complaint-switch">
                    <input
                      type="checkbox"
                      checked={requestRefund}
                      onChange={(event) => setRequestRefund(event.target.checked)}
                    />
                    <span>{t("complaint.refundEligibility")}</span>
                  </div>
                </label>
              </div>

              <label>
                <span>{t("complaint.subjectLabel")}</span>
                <input
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  placeholder={t("complaint.subjectPlaceholder")}
                  required
                />
              </label>

              <label>
                <span>{t("complaint.reasonLabel")}</span>
                <textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  rows={4}
                  placeholder={t("complaint.reasonPlaceholder")}
                  required
                />
              </label>

              <label>
                <span>{t("complaint.detailsLabel")}</span>
                <textarea
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  rows={4}
                  placeholder={t("complaint.detailsPlaceholder")}
                />
              </label>

              <label>
                <span>{t("complaint.evidenceImages")}</span>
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
                  {t("complaint.cancel")}
                </button>
                <button type="submit" className="complaint-submit-btn" disabled={submitting || !selectedOrderId}>
                  {submitting ? t("complaint.submitting") : t("complaint.submit")}
                </button>
              </div>
            </form>
          </div>
        )}

        <section className="complaint-card complaint-history">
          <div className="complaint-card-title">
            <h3>{t("complaint.mine")}</h3>
            <span>{t("complaint.caseCount", { count: complaints.length })}</span>
          </div>
          {complaints.length === 0 ? (
            <div className="complaint-state inline">{t("complaint.empty")}</div>
          ) : (
            <div className="complaint-history-list">
              {complaints.map((complaint) => (
                <article key={complaint.complaintId} className="complaint-history-item">
                  <div className="complaint-history-top">
                    <div>
                      <strong>#{complaint.complaintId}</strong>
                      <p>{t("complaint.orderLabel", { id: complaint.orderId })}</p>
                      {complaint.createdAt ? <p>{formatDate(complaint.createdAt, i18n.language)}</p> : null}
                    </div>
                    <span className={`complaint-history-status ${complaint.status.toLowerCase()}`}>
                      {t(`complaint.status.${complaint.status}`, complaint.status)}
                    </span>
                  </div>
                  <div className="complaint-history-body">
                    <p>
                      <strong>{t("complaint.subjectLabel")}</strong>
                      <span>{complaint.subject}</span>
                    </p>
                    <p>
                      <strong>{t("complaint.reasonLabel")}</strong>
                      <span>{complaint.reason}</span>
                    </p>
                  </div>
                  {complaint.resolutionNote ? (
                    <div className="complaint-resolution">
                      <strong>{t("complaint.adminResponse")}</strong>
                      <p>{complaint.resolutionNote}</p>
                    </div>
                  ) : (
                    <p className="complaint-empty-note">{t("complaint.waitingResponse")}</p>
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
