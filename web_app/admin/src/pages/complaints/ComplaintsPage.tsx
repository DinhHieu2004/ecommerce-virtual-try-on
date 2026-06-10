import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { complaintApi } from "../../features/complaints/api";
import type { ComplaintResponse } from "../../features/complaints/types";
import { includesQuery, paginate } from "../../utils/table";
import "./ComplaintsPage.css";

const STATUS_OPTIONS = ["ALL", "OPEN", "INVESTIGATING", "RESOLVED", "REJECTED"] as const;
const PAGE_SIZE = 8;

const STATUS_LABELS: Record<string, string> = {
  ALL: "Tat ca",
  OPEN: "Da gui",
  INVESTIGATING: "Dang xu ly",
  RESOLVED: "Da phan hoi",
  REJECTED: "Tu choi",
};

const getStatusTone = (status: ComplaintResponse["status"]) => {
  if (status === "OPEN") return "pending";
  if (status === "INVESTIGATING") return "processing";
  if (status === "RESOLVED") return "completed";
  return "cancelled";
};

export function ComplaintsPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<(typeof STATUS_OPTIONS)[number]>("ALL");
  const [complaints, setComplaints] = useState<ComplaintResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await complaintApi.getComplaints(status === "ALL" ? undefined : status);
        setComplaints(data);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Khong the tai danh sach khieu nai.");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [status]);

  const filteredComplaints = useMemo(
    () =>
      complaints.filter((complaint) =>
        includesQuery(
          query,
          complaint.complaintId,
          complaint.orderId,
          complaint.orderItemId,
          complaint.subject,
          complaint.reason,
          complaint.details,
          complaint.requesterId,
          complaint.shopId,
          complaint.status,
        ),
      ),
    [complaints, query],
  );

  const { currentPage, totalPages, pageItems } = useMemo(
    () => paginate(filteredComplaints, page, PAGE_SIZE),
    [filteredComplaints, page],
  );

  useEffect(() => {
    setPage(1);
  }, [status, query]);

  useEffect(() => {
    setPage(currentPage);
  }, [currentPage, totalPages]);

  const counts = complaints.reduce(
    (acc, item) => {
      acc.total += 1;
      acc[item.status] += 1;
      return acc;
    },
    { total: 0, OPEN: 0, INVESTIGATING: 0, RESOLVED: 0, REJECTED: 0 },
  );

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">Complaint center</p>
          <h1>Khiếu nại khách hàng</h1>
          <p>Danh sach complaint dang chay bang API admin va xem chi tiet tung don.</p>
        </div>
      </div>

      <div className="admin-stats">
        <article className="admin-stat-card">
          <span>Tong complaint</span>
          <strong>{counts.total}</strong>
        </article>
        <article className="admin-stat-card">
          <span>Open</span>
          <strong>{counts.OPEN}</strong>
        </article>
        <article className="admin-stat-card">
          <span>Investigating</span>
          <strong>{counts.INVESTIGATING}</strong>
        </article>
        <article className="admin-stat-card">
          <span>Resolved</span>
          <strong>{counts.RESOLVED}</strong>
        </article>
        <article className="admin-stat-card">
          <span>Rejected</span>
          <strong>{counts.REJECTED}</strong>
        </article>
      </div>

      <div className="admin-toolbar">
        <div className="admin-chip-group">
          {STATUS_OPTIONS.map((item) => (
            <button
              key={item}
              className={`admin-chip ${status === item ? "active" : ""}`}
              onClick={() => setStatus(item)}
              type="button"
            >
              {STATUS_LABELS[item]}
            </button>
          ))}
        </div>

        <input
          className="admin-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Tim theo complaint, order, subject, reason hoac requester"
        />
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}

      {loading ? (
        <div className="admin-empty">Dang tai khieu nai...</div>
      ) : filteredComplaints.length === 0 ? (
        <div className="admin-empty">Khong co khieu nai nao.</div>
      ) : (
        <>
          <div className="admin-table-shell">
            <table className="admin-table admin-table-compact">
              <thead>
                <tr>
                  <th>Complaint</th>
                  <th>Order</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Requester</th>
                  <th className="admin-table-actions">Action</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((complaint) => (
                <tr key={complaint.complaintId}>
                  <td>
                    <div className="admin-table-user">
                      <div className="admin-user-avatar">C</div>
                      <div>
                        <strong>#{complaint.complaintId}</strong>
                        <span>{complaint.reason}</span>
                      </div>
                    </div>
                  </td>
                  <td>{complaint.orderId}</td>
                  <td>{complaint.subject}</td>
                  <td>
                    <span className={`admin-status ${getStatusTone(complaint.status)}`}>
                      {STATUS_LABELS[complaint.status]}
                    </span>
                  </td>
                  <td>{complaint.requesterId}</td>
                  <td className="admin-table-actions">
                    <button type="button" onClick={() => navigate(`/complaints/${complaint.complaintId}`)}>
                      Xem chi tiet
                    </button>
                  </td>
                </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="admin-pagination">
            <span>
              Trang {currentPage} / {totalPages} - {filteredComplaints.length} muc
            </span>
            <div className="admin-pagination-actions">
              <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={currentPage <= 1}>
                Trang truoc
              </button>
              <button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={currentPage >= totalPages}>
                Trang sau
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
