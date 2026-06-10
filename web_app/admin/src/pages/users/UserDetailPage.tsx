import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { UserResponse } from "../../features/auth/api";
import { userApi } from "../../features/users/api";

const STATUS_OPTIONS: UserResponse["status"][] = ["ACTIVE", "BANNED", "INACTIVE"];

const getRoleLabel = (roles: UserResponse["roles"]) => {
  if (!roles?.length) return "USER";
  return roles.map((role) => role.name).join(", ");
};

export function UserDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [status, setStatus] = useState<UserResponse["status"]>("ACTIVE");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!id) {
        setError("Thieu user id.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const data = await userApi.getUser(id);
        setUser(data);
        setStatus(data.status);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Khong the tai chi tiet nguoi dung.");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [id]);

  const isAdmin = user?.roles?.some((role) => role.name === "ADMIN") ?? false;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id) return;

    try {
      setSaving(true);
      setError(null);
      setMessage(null);
      const updated = await userApi.updateUserStatus(id, { status });
      setUser(updated);
      setStatus(updated.status);
      setMessage("Da cap nhat trang thai nguoi dung.");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Khong the cap nhat trang thai.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">User detail</p>
          <h1>Chi tiet nguoi dung</h1>
          <p>Xem thong tin tai khoan va thay doi status ban/unban.</p>
        </div>
        <button className="admin-back-btn" onClick={() => navigate("/users")}>
          Quay lai
        </button>
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {message ? <div className="admin-notice success">{message}</div> : null}

      {loading ? (
        <div className="admin-empty">Dang tai chi tiet nguoi dung...</div>
      ) : !user ? (
        <div className="admin-empty">Khong tim thay nguoi dung.</div>
      ) : (
        <div className="admin-detail-grid">
          <section className="admin-card admin-detail-panel admin-user-detail-card">
            <div className="admin-user-detail-header">
              <div className="admin-user-avatar large">{user.username.slice(0, 1).toUpperCase()}</div>
              <div>
                <h3>{user.username}</h3>
                <p>{user.email}</p>
                <p className="admin-user-subtext">ID: {user.id}</p>
              </div>
            </div>

            <div className="admin-detail-meta">
              <div>
                <span className="admin-detail-label">Primary role</span>
                <strong>{getRoleLabel(user.roles)}</strong>
              </div>
              <div>
                <span className="admin-detail-label">Email verified</span>
                <strong>{user.emailVerified ? "Yes" : "No"}</strong>
              </div>
              <div>
                <span className="admin-detail-label">Admin access</span>
                <strong>{isAdmin ? "Granted" : "Denied"}</strong>
              </div>
              <div>
                <span className="admin-detail-label">Current status</span>
                <strong>{user.status}</strong>
              </div>
            </div>

            <div className="admin-user-role-list">
              {user.roles?.map((role) => (
                <span key={role.name} className="admin-status investigating">
                  {role.name}
                </span>
              ))}
            </div>
          </section>

          <form className="admin-card" onSubmit={handleSubmit}>
            <h3>Ban / unban</h3>
            <p className="admin-user-subtext">Doi status truc tiep tren backend. ACTIVE mo khoa, BANNED khoa, INACTIVE tam dung.</p>

            <label>
              <span>Status</span>
              <select value={status} onChange={(event) => setStatus(event.target.value as UserResponse["status"])}>
                {STATUS_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <div className="admin-user-actions admin-action-row">
              <button type="button" onClick={() => setStatus("BANNED")} className={status === "BANNED" ? "secondary" : ""}>
                Ban
              </button>
              <button type="button" onClick={() => setStatus("ACTIVE")} className={status === "ACTIVE" ? "secondary" : ""}>
                Unban
              </button>
            </div>

            <button type="submit" disabled={saving}>
              {saving ? "Dang luu..." : "Cap nhat status"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
