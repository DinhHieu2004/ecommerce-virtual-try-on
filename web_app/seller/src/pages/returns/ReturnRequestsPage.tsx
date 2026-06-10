import { useEffect, useMemo, useState } from "react";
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
      setError(loadError instanceof Error ? loadError.message : "Không thể tải danh sách hoàn tiền.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRequests();
  }, [status]);

  const filteredRequests = useMemo(() => requests, [requests]);

  const handleReview = async (requestId: string, nextStatus: "APPROVED" | "REJECTED") => {
    const note = window.prompt(nextStatus === "APPROVED" ? "Ghi chú phê duyệt" : "Lý do từ chối") || "";
    setBusyId(requestId);
    setError(null);
    setMessage(null);

    try {
      await reviewSellerReturnRequest(requestId, { status: nextStatus, note });
      setMessage(nextStatus === "APPROVED" ? "Đã duyệt yêu cầu hoàn tiền." : "Đã từ chối yêu cầu hoàn tiền.");
      await loadRequests();
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : "Không thể cập nhật yêu cầu.");
    } finally {
      setBusyId(null);
    }
  };

  const handleReceived = async (requestId: string) => {
    const note = window.prompt("Ghi chú xác nhận nhận hàng") || "";
    setBusyId(requestId);
    setError(null);
    setMessage(null);

    try {
      await confirmSellerReturnReceived(requestId, note);
      setMessage("Đã xác nhận nhận hàng và kích hoạt hoàn tiền.");
      await loadRequests();
    } catch (receiveError) {
      setError(receiveError instanceof Error ? receiveError.message : "Không thể xác nhận nhận hàng.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="returns-page">
      <div className="page-header">
        <div>
          <h1>Hoàn tiền / trả hàng</h1>
          <p>Theo dõi các yêu cầu từ buyer, duyệt hoặc xác nhận nhận hàng trước khi hoàn tiền.</p>
        </div>
      </div>

      <div className="tabs-section">
        {STATUS_OPTIONS.map((item) => (
          <button key={item} className={`tab ${status === item ? "active" : ""}`} onClick={() => setStatus(item)}>
            {item === "ALL" ? "Tất cả" : item}
          </button>
        ))}
      </div>

      {error ? <div className="notice error">{error}</div> : null}
      {message ? <div className="notice success">{message}</div> : null}

      <div className="returns-list">
        {loading ? (
          <div className="returns-empty">Đang tải yêu cầu...</div>
        ) : filteredRequests.length === 0 ? (
          <div className="returns-empty">Không có yêu cầu hoàn tiền nào.</div>
        ) : (
          filteredRequests.map((request) => {
            const canReview = request.status === "PENDING";
            const canConfirmReceived = request.status === "APPROVED" || request.status === "RETURNING";

            return (
              <article key={request.returnRequestId} className="return-card">
                <div className="return-card-top">
                  <div>
                    <strong>#{request.returnRequestId}</strong>
                    <p>Order: {request.orderId}</p>
                    <p>Item: {request.orderItemId}</p>
                  </div>
                  <span className={`return-status status-${request.status.toLowerCase()}`}>{request.status}</span>
                </div>

                <div className="return-grid">
                  <div>
                    <p><strong>Lý do:</strong> {request.reason}</p>
                    <p><strong>Địa chỉ lấy hàng:</strong> {request.pickupAddress}</p>
                    <p>
                      <strong>Tài khoản nhận tiền:</strong> {request.bankAccountNumber} - {request.bankAccountName} ({request.bankName})
                    </p>
                    <p><strong>Hết hạn:</strong> {formatDate(request.expiryAt)}</p>
                  </div>

                  <div className="return-evidence">
                    <strong>Bằng chứng</strong>
                    <div className="return-evidence-list">
                      {request.evidenceUrls.length > 0 ? request.evidenceUrls.map((url) => (
                        <a key={url} href={url} target="_blank" rel="noreferrer">
                          Ảnh
                        </a>
                      )) : <span>Không có</span>}
                    </div>
                  </div>
                </div>

                <div className="return-actions">
                  <button className="action-btn" onClick={() => navigate(`/returns/${request.returnRequestId}`)}>
                    Xem chi tiết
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
                    Nhắn buyer
                  </button>
                  {canReview ? (
                    <>
                      <button
                        className="action-btn"
                        disabled={busyId === request.returnRequestId}
                        onClick={() => void handleReview(request.returnRequestId, "APPROVED")}
                      >
                        Duyệt
                      </button>
                      <button
                        className="action-btn danger"
                        disabled={busyId === request.returnRequestId}
                        onClick={() => void handleReview(request.returnRequestId, "REJECTED")}
                      >
                        Từ chối
                      </button>
                    </>
                  ) : null}
                  {canConfirmReceived ? (
                    <button
                      className="action-btn primary"
                      disabled={busyId === request.returnRequestId}
                      onClick={() => void handleReceived(request.returnRequestId)}
                    >
                      Xác nhận đã nhận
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
