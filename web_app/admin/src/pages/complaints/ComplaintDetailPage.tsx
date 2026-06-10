import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { complaintApi } from "../../features/complaints/api";
import type { ComplaintResponse } from "../../features/complaints/types";
import "./ComplaintsPage.css";

const STATUS_LABELS: Record<string, string> = {
  OPEN: "Da gui",
  INVESTIGATING: "Dang xu ly",
  RESOLVED: "Da phan hoi",
  REJECTED: "Tu choi",
};

const getDefaultNextStatus = (status: ComplaintResponse["status"]) => {
  if (status === "OPEN") return "INVESTIGATING" as const;
  if (status === "INVESTIGATING") return "RESOLVED" as const;
  return status;
};

const getStatusTone = (status: ComplaintResponse["status"]) => {
  if (status === "OPEN") return "pending";
  if (status === "INVESTIGATING") return "processing";
  if (status === "RESOLVED") return "completed";
  return "cancelled";
};

export function ComplaintDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [complaint, setComplaint] = useState<ComplaintResponse | null>(null);
  const [status, setStatus] = useState<ComplaintResponse["status"]>("OPEN");
  const [note, setNote] = useState("");
  const [refundCompleted, setRefundCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!id) {
        setError("Thieu complaint id.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const data = await complaintApi.getComplaintDetail(id);
        setComplaint(data);
        setStatus(getDefaultNextStatus(data.status));
        setNote(data.resolutionNote || "");
        setRefundCompleted(data.refundCompleted);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Khong the tai chi tiet khieu nai.");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [id]);

  const statusOptions = useMemo(
    () =>
      complaint
        ? complaint.status === "OPEN"
          ? (["INVESTIGATING", "RESOLVED", "REJECTED"] as const)
          : complaint.status === "INVESTIGATING"
            ? (["RESOLVED", "REJECTED"] as const)
            : ([] as const)
        : ([] as const),
    [complaint],
  );

  const canRespond = statusOptions.length > 0;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id) return;

    try {
      setSaving(true);
      setError(null);
      setMessage(null);

      const updated = await complaintApi.respondComplaint(id, {
        status,
        note,
        refundCompleted,
      });

      setComplaint(updated);
      setMessage("Da cap nhat phan hoi khieu nai.");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Khong the luu phan hoi.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">Complaint detail</p>
          <h1>Phan hoi khieu nai</h1>
          <p>Xem thong tin complaint va cap nhat trang thai xu ly.</p>
        </div>
        <button className="admin-back-btn" onClick={() => navigate("/complaints")}>
          Quay lai
        </button>
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {message ? <div className="admin-notice success">{message}</div> : null}

      {loading ? (
        <div className="admin-empty">Dang tai...</div>
      ) : !complaint ? (
        <div className="admin-empty">Khong tim thay khieu nai.</div>
      ) : (
        <div className="admin-detail-grid">
          <section className="admin-card admin-detail-panel">
            <div className="admin-detail-head">
              <div>
                <span className="admin-detail-label">Complaint ID</span>
                <strong>#{complaint.complaintId}</strong>
              </div>
              <span className={`admin-status ${getStatusTone(complaint.status)}`}>
                {STATUS_LABELS[complaint.status]}
              </span>
            </div>

            <div className="admin-detail-meta">
              <div>
                <span className="admin-detail-label">Order</span>
                <strong>{complaint.orderId}</strong>
              </div>
              <div>
                <span className="admin-detail-label">Item</span>
                <strong>{complaint.orderItemId || "--"}</strong>
              </div>
              <div>
                <span className="admin-detail-label">Requester</span>
                <strong>{complaint.requesterId}</strong>
              </div>
              <div>
                <span className="admin-detail-label">Shop</span>
                <strong>{complaint.shopId || "--"}</strong>
              </div>
              <div>
                <span className="admin-detail-label">Refund requested</span>
                <strong>{complaint.refundRequested ? "Yes" : "No"}</strong>
              </div>
              <div>
                <span className="admin-detail-label">Refund completed</span>
                <strong>{complaint.refundCompleted ? "Yes" : "No"}</strong>
              </div>
            </div>

            <div className="admin-detail-stack">
              <div>
                <span className="admin-detail-label">Subject</span>
                <p>{complaint.subject}</p>
              </div>
              <div>
                <span className="admin-detail-label">Reason</span>
                <p>{complaint.reason}</p>
              </div>
              <div>
                <span className="admin-detail-label">Details</span>
                <p>{complaint.details || "--"}</p>
              </div>
            </div>

            {complaint.evidenceUrls.length > 0 ? (
              <div className="admin-detail-stack">
                <span className="admin-detail-label">Evidence</span>
                <div className="admin-evidence">
                  {complaint.evidenceUrls.map((url) => (
                    <a key={url} href={url} target="_blank" rel="noreferrer">
                      Open evidence
                    </a>
                  ))}
                </div>
              </div>
            ) : null}
          </section>

          <form className="admin-card admin-detail-panel" onSubmit={handleSubmit}>
            <h3>Admin response</h3>

            {canRespond ? (
              <>
                <label>
                  <span>Status</span>
                  <select value={status} onChange={(event) => setStatus(event.target.value as ComplaintResponse["status"])}>
                    {statusOptions.map((item) => (
                      <option key={item} value={item}>
                        {STATUS_LABELS[item]}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>Note</span>
                  <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={8} />
                </label>

                <label className="admin-switch">
                  <input type="checkbox" checked={refundCompleted} onChange={(event) => setRefundCompleted(event.target.checked)} />
                  <span>Refund completed</span>
                </label>

                <button type="submit" disabled={saving}>
                  {saving ? "Dang luu..." : "Luu phan hoi"}
                </button>
              </>
            ) : (
              <div className="admin-empty">Complaint nay da o trang thai cuoi, khong the cap nhat them.</div>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
