import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { useAdminAuth } from "../../context/AdminAuthContext";
import type { UserResponse } from "../../features/auth/api";
import { PERMISSIONS, hasPermission } from "../../features/auth/permissions";
import { roleApi } from "../../features/roles/api";
import { userApi } from "../../features/users/api";

const STATUS_OPTIONS: UserResponse["status"][] = ["ACTIVE", "BANNED", "INACTIVE"];

const getRoleLabel = (roles: UserResponse["roles"]) => {
  if (!roles?.length) return "USER";
  return roles.map((role) => role.name).join(", ");
};

export function UserDetailPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user: currentUser } = useAdminAuth();
  const { id } = useParams<{ id: string }>();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [availableRoles, setAvailableRoles] = useState<string[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [status, setStatus] = useState<UserResponse["status"]>("ACTIVE");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const canAssignRoles =
    hasPermission(currentUser, PERMISSIONS.ROLE_VIEW) && hasPermission(currentUser, PERMISSIONS.ROLE_ASSIGN);

  useEffect(() => {
    const load = async () => {
      if (!id) {
        setError(t("users.missingId"));
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const data = await userApi.getUser(id);
        setUser(data);
        setStatus(data.status);
        setSelectedRoles(data.roles?.map((role) => role.name) ?? []);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : t("users.detailLoadError"));
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [id, t]);

  useEffect(() => {
    if (!canAssignRoles) return;

    const loadRoles = async () => {
      try {
        const roles = await roleApi.getRoles();
        setAvailableRoles(roles.map((role) => role.name).sort((left, right) => left.localeCompare(right)));
      } catch {
        setAvailableRoles([]);
      }
    };

    void loadRoles();
  }, [canAssignRoles]);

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
      setMessage(t("users.updated"));
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t("users.updateError"));
    } finally {
      setSaving(false);
    }
  };

  const toggleRole = (role: string) => {
    setSelectedRoles((current) => (current.includes(role) ? current.filter((item) => item !== role) : [...current, role]));
  };

  const handleRoleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id || !canAssignRoles) return;

    try {
      setSaving(true);
      setError(null);
      setMessage(null);
      const updated = await userApi.updateUserRoles(id, { roles: selectedRoles });
      setUser(updated);
      setSelectedRoles(updated.roles?.map((role) => role.name) ?? []);
      setMessage("User roles updated.");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to update user roles.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">{t("users.detailKicker")}</p>
          <h1>{t("users.detailTitle")}</h1>
          <p>{t("users.detailSubtitle")}</p>
        </div>
        <button className="admin-back-btn" onClick={() => navigate("/users")}>
          {t("users.back")}
        </button>
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {message ? <div className="admin-notice success">{message}</div> : null}

      {loading ? (
        <div className="admin-empty">{t("users.loadingDetail")}</div>
      ) : !user ? (
        <div className="admin-empty">{t("users.notFound")}</div>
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
                <span className="admin-detail-label">{t("users.primaryRole")}</span>
                <strong>{getRoleLabel(user.roles)}</strong>
              </div>
              <div>
                <span className="admin-detail-label">{t("users.emailVerified")}</span>
                <strong>{user.emailVerified ? t("common.yes") : t("common.no")}</strong>
              </div>
              <div>
                <span className="admin-detail-label">{t("users.adminAccess")}</span>
                <strong>{isAdmin ? t("users.granted") : t("users.denied")}</strong>
              </div>
              <div>
                <span className="admin-detail-label">{t("users.currentStatus")}</span>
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
            <h3>{t("users.banUnban")}</h3>
            <p className="admin-user-subtext">{t("users.banUnbanSubtitle")}</p>

            <label>
              <span>{t("common.status")}</span>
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
                {t("users.ban")}
              </button>
              <button type="button" onClick={() => setStatus("ACTIVE")} className={status === "ACTIVE" ? "secondary" : ""}>
                {t("users.unban")}
              </button>
            </div>

            <button type="submit" disabled={saving}>
              {saving ? t("users.saving") : t("users.updateStatus")}
            </button>
          </form>

          {canAssignRoles ? (
            <form className="admin-card" onSubmit={handleRoleSubmit}>
              <h3>{t("users.assignRoles")}</h3>
              <p className="admin-user-subtext">{t("users.assignRolesHint")}</p>

              <div className="admin-user-role-list">
                {availableRoles.map((role) => (
                  <button
                    className={`admin-chip ${selectedRoles.includes(role) ? "active" : ""}`}
                    key={role}
                    onClick={() => toggleRole(role)}
                    type="button"
                  >
                    {role}
                  </button>
                ))}
              </div>

              <button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save roles"}
              </button>
            </form>
          ) : null}
        </div>
      )}
    </div>
  );
}
