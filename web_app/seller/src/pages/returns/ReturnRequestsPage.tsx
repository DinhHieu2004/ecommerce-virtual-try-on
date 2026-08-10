import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useChat } from "../../features/chat";
import {
  confirmSellerReturnReceived,
  getSellerReturnRequests,
  reviewSellerReturnRequest,
} from "../../features/orders/api";
import type { ReturnRequestResponse } from "../../features/orders/types";
import "./ReturnRequestsPage.css";

const STATUS_OPTIONS = [
  "ALL",
  "PENDING",
  "APPROVED",
  "RETURNING",
  "REFUNDED",
  "COMPLETED",
  "REJECTED",
  "AUTO_REJECTED",
];

function formatDate(value?: string | null) {
  return value ? new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "--";
}

export const ReturnRequestsPage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { openChat } = useChat();
  const [status, setStatus] = useState("ALL");
  const [requests, setRequests] = useState<ReturnRequestResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadRequests = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getSellerReturnRequests({
        status: status === "ALL" ? undefined : status,
      });
      setRequests(data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t("returns.loadError"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRequests();
  }, [status]);

  const filteredRequests = useMemo(() => requests, [requests]);

  const handleReview = async (requestId: string, nextStatus: "APPROVED" | "REJECTED") => {
    const note = window.prompt(nextStatus === "APPROVED" ? t("returns.approvePrompt") : t("returns.rejectPrompt")) || "";
    setBusyId(requestId);
    setError(null);
    setMessage(null);

    try {
      await reviewSellerReturnRequest(requestId, { status: nextStatus, note });
      setMessage(nextStatus === "APPROVED" ? t("returns.approvedMessage") : t("returns.rejectedMessage"));
      await loadRequests();
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : t("returns.updateError"));
    } finally {
      setBusyId(null);
    }
  };

  const handleReceived = async (requestId: string) => {
    const note = window.prompt(t("returns.receivedPrompt")) || "";
    setBusyId(requestId);
    setError(null);
    setMessage(null);

    try {
      await confirmSellerReturnReceived(requestId, note);
      setMessage(t("returns.receivedMessage"));
      await loadRequests();
    } catch (receiveError) {
      setError(receiveError instanceof Error ? receiveError.message : t("returns.receivedError"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="returns-page">
      <div className="page-header">
        <div>
          <h1>{t("returns.title")}</h1>
          <p>{t("returns.subtitle")}</p>
        </div>
      </div>

      <div className="tabs-section">
        {STATUS_OPTIONS.map((item) => (
          <button key={item} className={`tab ${status === item ? "active" : ""}`} onClick={() => setStatus(item)}>
            {item === "ALL" ? t("returns.all") : item}
          </button>
        ))}
      </div>

      {error ? <div className="notice error">{error}</div> : null}
      {message ? <div className="notice success">{message}</div> : null}

      <div className="returns-list">
        {loading ? (
          <div className="returns-empty">{t("returns.loading")}</div>
        ) : filteredRequests.length === 0 ? (
          <div className="returns-empty">{t("returns.empty")}</div>
        ) : (
          filteredRequests.map((request) => {
            const canReview = request.status === "PENDING";
            const canConfirmReceived = request.status === "APPROVED" || request.status === "RETURNING";

            return (
              <article key={request.returnRequestId} className="return-card">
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

                <div className="return-actions">
                  <button className="action-btn" onClick={() => navigate(`/returns/${request.returnRequestId}`)}>
                    {t("returns.viewDetail")}
                  </button>
                  <button
                    className="action-btn"
                    onClick={() =>
                      openChat({
                        participantId: request.requesterId,
                        title: request.requesterId,
                        avatar: undefined,
                      })
                    }
                  >
                    {t("returns.messageBuyer")}
                  </button>
                  {canReview ? (
                    <>
                      <button
                        className="action-btn"
                        disabled={busyId === request.returnRequestId}
                        onClick={() => void handleReview(request.returnRequestId, "APPROVED")}
                      >
                        {t("returns.approve")}
                      </button>
                      <button
                        className="action-btn danger"
                        disabled={busyId === request.returnRequestId}
                        onClick={() => void handleReview(request.returnRequestId, "REJECTED")}
                      >
                        {t("returns.reject")}
                      </button>
                    </>
                  ) : null}
                  {canConfirmReceived ? (
                    <button
                      className="action-btn primary"
                      disabled={busyId === request.returnRequestId}
                      onClick={() => void handleReceived(request.returnRequestId)}
                    >
                      {t("returns.confirmReceived")}
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
