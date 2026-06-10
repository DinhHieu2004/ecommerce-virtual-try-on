import { useEffect, useMemo, useState } from "react";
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
        setError("Thiếu mã yêu cầu hoàn tiền.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setRequest(await getSellerReturnRequestDetail(id));
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Không thể tải chi tiết hoàn tiền.");
      } finally {
        setLoading(false);
      }
    };

    void loadDetail();
  }, [id]);

  const canReview = request?.status === "PENDING";
  const canConfirmReceived = request?.status === "APPROVED" || request?.status === "RETURNING";

  const handleAction = async (nextStatus: "APPROVED" | "REJECTED") => {
    if (!request) {
      return;
    }

    const note = window.prompt(nextStatus === "APPROVED" ? "Ghi chú phê duyệt" : "Lý do từ chối") || "";
    setBusy(true);
    setMessage(null);
    setError(null);

    try {
      await reviewSellerReturnRequest(request.returnRequestId, { status: nextStatus, note });
      setRequest(await getSellerReturnRequestDetail(request.returnRequestId));
      setMessage(nextStatus === "APPROVED" ? "Đã duyệt yêu cầu hoàn tiền." : "Đã từ chối yêu cầu hoàn tiền.");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Không thể cập nhật yêu cầu.");
    } finally {
      setBusy(false);
    }
  };

  const handleReceived = async () => {
    if (!request) {
      return;
    }

    const note = window.prompt("Ghi chú xác nhận nhận hàng") || "";
    setBusy(true);
    setMessage(null);
    setError(null);

    try {
      await confirmSellerReturnReceived(request.returnRequestId, note);
      setRequest(await getSellerReturnRequestDetail(request.returnRequestId));
      setMessage("Đã xác nhận nhận hàng và kích hoạt hoàn tiền.");
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Không thể xác nhận nhận hàng.");
    } finally {
      setBusy(false);
    }
  };

  const timeline = useMemo(
    () => [
      { label: "Tạo yêu cầu", value: request?.createdAt },
      { label: "Duyệt", value: request?.approvedAt },
      { label: "Từ chối", value: request?.rejectedAt },
      { label: "Trả hàng", value: request?.returningAt },
      { label: "Hoàn tiền", value: request?.refundedAt },
      { label: "Hoàn tất", value: request?.completedAt },
    ],
    [request],
  );

  return (
    <div className="returns-page">
      <div className="page-header">
        <div>
          <h1>Chi tiết hoàn tiền</h1>
          <p>Xem đầy đủ tiến trình và xử lý yêu cầu từ buyer.</p>
        </div>
        <button className="action-btn" onClick={() => navigate("/returns")}>
          Quay lại
        </button>
      </div>

      {error ? <div className="notice error">{error}</div> : null}
      {message ? <div className="notice success">{message}</div> : null}

      {loading ? (
        <div className="returns-empty">Đang tải chi tiết...</div>
      ) : !request ? (
        <div className="returns-empty">Không tìm thấy yêu cầu hoàn tiền.</div>
      ) : (
        <div className="return-card">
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
                  title: `Hoàn tiền - ${request.orderId}`,
                  threadType: "RETURN",
                  threadLabel: `Return ${request.returnRequestId}`,
                  referenceId: request.returnRequestId,
                })
              }
            >
              Nhắn buyer
            </button>
            {canReview ? (
              <>
                <button className="action-btn" disabled={busy} onClick={() => void handleAction("APPROVED")}>
                  Duyệt
                </button>
                <button className="action-btn danger" disabled={busy} onClick={() => void handleAction("REJECTED")}>
                  Từ chối
                </button>
              </>
            ) : null}
            {canConfirmReceived ? (
              <button className="action-btn primary" disabled={busy} onClick={() => void handleReceived()}>
                Xác nhận đã nhận
              </button>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
