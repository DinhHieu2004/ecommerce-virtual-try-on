import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { useChat } from "../../features/chat";
import {
  confirmSellerReturnReceived,
  getSellerReturnRequestDetail,
  reviewSellerReturnRequest,
} from "../../features/orders/api";
import type { ReturnRequestResponse } from "../../features/orders/types";
import "./ReturnRequestsPage.css";

function formatDate(value?: string | null) {
  return value
    ? new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
    : "--";
}

export const ReturnRequestDetailPage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { openChat } = useChat();
  const { id } = useParams<{ id: string }>();
  const [request, setRequest] = useState<ReturnRequestResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const loadDetail = async () => {
      if (!id) {
        setError(t("returns.missingId"));
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setRequest(await getSellerReturnRequestDetail(id));
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : t("returns.detailLoadError"));
      } finally {
        setLoading(false);
      }
    };

    void loadDetail();
  }, [id, t]);

  const canReview = request?.status === "PENDING";
  const canConfirmReceived = request?.status === "APPROVED" || request?.status === "RETURNING";

  const handleAction = async (nextStatus: "APPROVED" | "REJECTED") => {
    if (!request) {
      return;
    }

    const note = window.prompt(nextStatus === "APPROVED" ? t("returns.approvePrompt") : t("returns.rejectPrompt")) || "";
    setBusy(true);
    setMessage(null);
    setError(null);

    try {
      await reviewSellerReturnRequest(request.returnRequestId, { status: nextStatus, note });
      setRequest(await getSellerReturnRequestDetail(request.returnRequestId));
      setMessage(nextStatus === "APPROVED" ? t("returns.approvedMessage") : t("returns.rejectedMessage"));
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : t("returns.updateError"));
    } finally {
      setBusy(false);
    }
  };

  const handleReceived = async () => {
    if (!request) {
      return;
    }

    const note = window.prompt(t("returns.receivedPrompt")) || "";
    setBusy(true);
    setMessage(null);
    setError(null);

    try {
      await confirmSellerReturnReceived(request.returnRequestId, note);
      setRequest(await getSellerReturnRequestDetail(request.returnRequestId));
      setMessage(t("returns.receivedMessage"));
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : t("returns.receivedError"));
    } finally {
      setBusy(false);
    }
  };

  const timeline = useMemo(
    () => [
      { label: t("returns.timeline.created"), value: request?.createdAt },
      { label: t("returns.timeline.approved"), value: request?.approvedAt },
      { label: t("returns.timeline.rejected"), value: request?.rejectedAt },
      { label: t("returns.timeline.returning"), value: request?.returningAt },
      { label: t("returns.timeline.refunded"), value: request?.refundedAt },
      { label: t("returns.timeline.completed"), value: request?.completedAt },
    ],
    [request, t],
  );

  return (
    <div className="returns-page">
      <div className="page-header">
        <div>
          <h1>{t("returns.detailTitle")}</h1>
          <p>{t("returns.detailSubtitle")}</p>
        </div>
        <button className="action-btn" onClick={() => navigate("/returns")}>
          {t("returns.back")}
        </button>
      </div>

      {error ? <div className="notice error">{error}</div> : null}
      {message ? <div className="notice success">{message}</div> : null}

      {loading ? (
        <div className="returns-empty">{t("returns.detailLoading")}</div>
      ) : !request ? (
        <div className="returns-empty">{t("returns.notFound")}</div>
      ) : (
        <div className="return-card">
          <div className="return-card-top">
            <div>
              <strong>#{request.returnRequestId}</strong>
              <p>{t("common.order")} {request.orderId}</p>
              <p>{t("common.item")} {request.orderItemId}</p>
            </div>
            <span className={`return-status status-${request.status.toLowerCase()}`}>{request.status}</span>
          </div>

          <div className="return-grid">
            <div>
              <p><strong>{t("returns.reason")}</strong> {request.reason}</p>
              <p><strong>{t("returns.pickupAddress")}</strong> {request.pickupAddress}</p>
              <p>
                <strong>{t("returns.bankAccount")}</strong> {request.bankAccountNumber} - {request.bankAccountName} ({request.bankName})
              </p>
              <p><strong>{t("returns.expiry")}</strong> {formatDate(request.expiryAt)}</p>
            </div>

            <div className="return-evidence">
              <strong>{t("returns.evidence")}</strong>
              <div className="return-evidence-list">
                {request.evidenceUrls.length > 0 ? request.evidenceUrls.map((url) => (
                  <a key={url} href={url} target="_blank" rel="noreferrer">
                    {t("returns.image")}
                  </a>
                )) : <span>{t("returns.noEvidence")}</span>}
              </div>
            </div>
          </div>

          <div className="return-timeline">
            {timeline.map((item) => (
              <div key={item.label} className="return-timeline-item">
                <span>{item.label}</span>
                <strong>{formatDate(item.value)}</strong>
              </div>
            ))}
          </div>

          <div className="return-actions">
            <button
              className="action-btn"
              onClick={() =>
                openChat({
                  participantId: request.requesterId,
                  title: `Return - ${request.orderId}`,
                  threadType: "RETURN",
                  threadLabel: `Return ${request.returnRequestId}`,
                  referenceId: request.returnRequestId,
                })
              }
            >
              {t("returns.messageBuyer")}
            </button>
            {canReview ? (
              <>
                <button className="action-btn" disabled={busy} onClick={() => void handleAction("APPROVED")}>
                  {t("returns.approve")}
                </button>
                <button className="action-btn danger" disabled={busy} onClick={() => void handleAction("REJECTED")}>
                  {t("returns.reject")}
                </button>
              </>
            ) : null}
            {canConfirmReceived ? (
              <button className="action-btn primary" disabled={busy} onClick={() => void handleReceived()}>
                {t("returns.confirmReceived")}
              </button>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
