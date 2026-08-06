import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { Header } from "../../features/header/Header";
import { useChat } from "../../features/chat";
import { orderApi } from "../../features/order/api/orderApi";
import { getOrderStatusLabel } from "../../features/order/status";
import type { OrderResponse } from "../../features/order/types";
import { fetchShopDetail } from "../../features/shop/api";
import type { ShopDetail } from "../../features/shop/types";
import "./RefundRequestPage.css";

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(value || 0);

const formatDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "--";

const RETURN_WINDOW_DAYS = 15;
const RETURN_WINDOW_MS = RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000;

export const RefundRequestPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { openChat } = useChat();
  const { orderId, orderItemId } = useParams<{ orderId: string; orderItemId: string }>();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [shop, setShop] = useState<ShopDetail | null>(null);
  const [reason, setReason] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankAccountName, setBankAccountName] = useState("");
  const [bankName, setBankName] = useState("");
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const loadOrder = async () => {
      if (!orderId || !orderItemId) {
        setError(t("refund.missingOrder"));
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const data = await orderApi.getDetailOrder(orderId);
        setOrder(data);

        const address = [data.receiverInfoResponse?.detail, data.receiverInfoResponse?.ward, data.receiverInfoResponse?.district, data.receiverInfoResponse?.city]
          .filter(Boolean)
          .join(", ");

        setPickupAddress(address || "");
        setBankAccountName(data.receiverInfoResponse?.receiverName || "");

        const targetItem = data.items.find((item) => item.orderItemId === orderItemId);
        if (targetItem?.shopId) {
          try {
            setShop(await fetchShopDetail(targetItem.shopId));
          } catch {
            setShop(null);
          }
        }
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : t("refund.loadError"));
      } finally {
        setLoading(false);
      }
    };

    void loadOrder();
  }, [orderId, orderItemId, t]);

  const selectedItem = useMemo(
    () => order?.items.find((item) => item.orderItemId === orderItemId) || null,
    [order, orderItemId],
  );

  const isEligible = useMemo(() => {
    if (!order?.completedAt || order.status !== "COMPLETED" || order.refundCompleted) {
      return false;
    }

    const completedTime = new Date(order.completedAt).getTime();
    return Date.now() - completedTime <= RETURN_WINDOW_MS;
  }, [order]);

  const handleFilesChange = (event: ChangeEvent<HTMLInputElement>) => {
    setEvidenceFiles(Array.from(event.target.files || []));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!orderId || !orderItemId) {
      return;
    }

    if (!isEligible) {
      setError(t("refund.ineligible"));
      return;
    }

    setSubmitting(true);
    setError(null);
    setMessage(null);

    try {
      const evidenceUrls =
        evidenceFiles.length > 0 ? await orderApi.uploadFiles(evidenceFiles) : [];

      await orderApi.createReturnRequest({
        orderId,
        orderItemId,
        reason,
        pickupAddress,
        bankAccountNumber,
        bankAccountName,
        bankName,
        evidenceUrls,
      });

      setMessage(t("refund.submitted"));
      setReason("");
      setEvidenceFiles([]);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t("refund.submitError"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="refund-page">
      <Header />
      <div className="refund-shell">
        <div className="refund-heading">
          <div>
            <h1>{t("refund.title")}</h1>
            <p>{t("refund.subtitle")}</p>
          </div>
          <button className="refund-back-btn" onClick={() => navigate(-1)}>
            {t("common.back")}
          </button>
        </div>

        {error ? <div className="refund-message error">{error}</div> : null}
        {message ? <div className="refund-message success">{message}</div> : null}

        {loading ? (
          <div className="refund-state">{t("refund.loading")}</div>
        ) : !order || !selectedItem ? (
          <div className="refund-state">{t("refund.notFound")}</div>
        ) : !isEligible ? (
          <div className="refund-state">
            {t("refund.windowExpired", { days: RETURN_WINDOW_DAYS })}
          </div>
        ) : (
          <div className="refund-layout">
            <section className="refund-card">
              <h3>{t("refund.info")}</h3>
              <div className="refund-order-info">
                <p><strong>{t("refund.order")}</strong> #{order.orderId}</p>
                <p><strong>{t("refund.product")}</strong> {selectedItem.productName}</p>
                <p><strong>{t("refund.status")}</strong> {getOrderStatusLabel(order.status, t)}</p>
                <p><strong>{t("refund.completed")}</strong> {formatDate(order.completedAt)}</p>
                <p><strong>{t("refund.value")}</strong> {formatCurrency(selectedItem.finalPrice || 0)}</p>
                <p><strong>{t("refund.shop")}</strong> {shop?.name || selectedItem.shopId}</p>
              </div>
              <button
                type="button"
                className="refund-chat-btn"
                disabled={!shop}
                onClick={() => {
                  if (!shop) return;
                  openChat({
                    participantId: shop.ownerId,
                    title: `${t("refund.title")} - ${shop.name}`,
                    avatar: shop.avatar,
                    threadType: "RETURN",
                    threadLabel: t("refund.threadLabel", { orderId: order.orderId, itemId: selectedItem.orderItemId }),
                    referenceId: selectedItem.orderItemId,
                  });
                }}
              >
                {t("refund.messageSeller")}
              </button>
            </section>

            <form className="refund-card refund-form" onSubmit={handleSubmit}>
              <label>
                <span>{t("refund.reason")}</span>
                <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={4} required />
              </label>

              <label>
                <span>{t("refund.pickupAddress")}</span>
                <textarea
                  value={pickupAddress}
                  onChange={(event) => setPickupAddress(event.target.value)}
                  rows={3}
                  required
                />
              </label>

              <div className="refund-grid">
                <label>
                  <span>{t("refund.accountNumber")}</span>
                  <input
                    value={bankAccountNumber}
                    onChange={(event) => setBankAccountNumber(event.target.value)}
                    required
                  />
                </label>
                <label>
                  <span>{t("refund.accountName")}</span>
                  <input
                    value={bankAccountName}
                    onChange={(event) => setBankAccountName(event.target.value)}
                    required
                  />
                </label>
              </div>

              <label>
                <span>{t("refund.bankName")}</span>
                <input value={bankName} onChange={(event) => setBankName(event.target.value)} required />
              </label>

              <label>
                <span>{t("refund.evidence")}</span>
                <input type="file" multiple accept="image/*" onChange={handleFilesChange} />
              </label>

              {evidenceFiles.length > 0 ? (
                <div className="refund-evidence-list">
                  {evidenceFiles.map((file) => (
                    <span key={`${file.name}-${file.lastModified}`}>{file.name}</span>
                  ))}
                </div>
              ) : null}

              <button type="submit" className="refund-submit-btn" disabled={submitting}>
                {submitting ? t("common.sending") : t("refund.submit")}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
