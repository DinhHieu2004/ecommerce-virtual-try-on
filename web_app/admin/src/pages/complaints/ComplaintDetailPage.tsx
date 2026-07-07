import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { complaintApi } from "../../features/complaints/api";
import type { ComplaintResponse } from "../../features/complaints/types";
import "./ComplaintsPage.css";

const STATUS_LABEL_KEYS: Record<string, string> = {
  OPEN: "statusLabels.open",
  INVESTIGATING: "statusLabels.investigating",
  RESOLVED: "statusLabels.resolved",
  REJECTED: "statusLabels.rejected",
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
  const { t } = useTranslation();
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
        setError(t("complaints.missingId"));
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
        setError(loadError instanceof Error ? loadError.message : t("complaints.detailLoadError"));
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [id, t]);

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
      setMessage(t("complaints.responseSaved"));
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t("complaints.responseSaveError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">{t("complaints.detailKicker")}</p>
          <h1>{t("complaints.detailTitle")}</h1>
          <p>{t("complaints.detailSubtitle")}</p>
        </div>
        <button className="admin-back-btn" onClick={() => navigate("/complaints")}>
          {t("orders.back")}
        </button>
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {message ? <div className="admin-notice success">{message}</div> : null}

      {loading ? (
        <div className="admin-empty">{t("common.loading")}</div>
      ) : !complaint ? (
        <div className="admin-empty">{t("complaints.notFound")}</div>
      ) : (
        <div className="admin-detail-grid">
          <section className="admin-card admin-detail-panel">
            <div className="admin-detail-head">
              <div>
                <span className="admin-detail-label">{t("complaints.complaint")} ID</span>
                <strong>#{complaint.complaintId}</strong>
              </div>
              <span className={`admin-status ${getStatusTone(complaint.status)}`}>{t(STATUS_LABEL_KEYS[complaint.status])}</span>
            </div>

            <div className="admin-detail-meta">
              <div>
                <span className="admin-detail-label">{t("complaints.order")}</span>
                <strong>{complaint.orderId}</strong>
              </div>
              <div>
                <span className="admin-detail-label">{t("complaints.item")}</span>
                <strong>{complaint.orderItemId || "--"}</strong>
              </div>
              <div>
                <span className="admin-detail-label">{t("complaints.requester")}</span>
                <strong>{complaint.requesterId}</strong>
              </div>
              <div>
                <span className="admin-detail-label">{t("complaints.shop")}</span>
                <strong>{complaint.shopId || "--"}</strong>
              </div>
              <div>
                <span className="admin-detail-label">{t("complaints.refundRequested")}</span>
                <strong>{complaint.refundRequested ? t("common.yes") : t("common.no")}</strong>
              </div>
              <div>
                <span className="admin-detail-label">{t("complaints.refundCompleted")}</span>
                <strong>{complaint.refundCompleted ? t("common.yes") : t("common.no")}</strong>
              </div>
            </div>

            <div className="admin-detail-stack">
              <div>
                <span className="admin-detail-label">{t("complaints.subject")}</span>
                <p>{complaint.subject}</p>
              </div>
              <div>
                <span className="admin-detail-label">{t("complaints.reason")}</span>
                <p>{complaint.reason}</p>
              </div>
              <div>
                <span className="admin-detail-label">{t("complaints.details")}</span>
                <p>{complaint.details || "--"}</p>
              </div>
            </div>

            {complaint.evidenceUrls.length > 0 ? (
              <div className="admin-detail-stack">
                <span className="admin-detail-label">{t("complaints.evidence")}</span>
                <div className="admin-evidence">
                  {complaint.evidenceUrls.map((url) => (
                    <a key={url} href={url} target="_blank" rel="noreferrer">
                      {t("complaints.openEvidence")}
                    </a>
                  ))}
                </div>
              </div>
            ) : null}
          </section>

          <form className="admin-card admin-detail-panel" onSubmit={handleSubmit}>
            <h3>{t("complaints.adminResponse")}</h3>

            {canRespond ? (
              <>
                <label>
                  <span>{t("common.status")}</span>
                  <select value={status} onChange={(event) => setStatus(event.target.value as ComplaintResponse["status"])}>
                    {statusOptions.map((item) => (
                      <option key={item} value={item}>
                        {t(STATUS_LABEL_KEYS[item])}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>{t("complaints.note")}</span>
                  <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={8} />
                </label>

                <label className="admin-switch">
                  <input type="checkbox" checked={refundCompleted} onChange={(event) => setRefundCompleted(event.target.checked)} />
                  <span>{t("complaints.refundCompleted")}</span>
                </label>

                <button type="submit" disabled={saving}>
                  {saving ? t("actions.saving") : t("complaints.saveResponse")}
                </button>
              </>
            ) : (
              <div className="admin-empty">{t("complaints.finalState")}</div>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
