import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import type { UserResponse } from "../../features/auth/api";
import { userApi } from "../../features/users/api";

type RoleFilter = "ALL" | "ADMIN" | "USER";
type StatusFilter = "ALL" | "ACTIVE" | "BANNED" | "INACTIVE";

const PAGE_SIZE = 8;

const ROLE_OPTIONS: { value: RoleFilter; labelKey: string }[] = [
  { value: "ALL", labelKey: "common.all" },
  { value: "ADMIN", labelKey: "users.admin" },
  { value: "USER", labelKey: "users.buyerSeller" },
];

const STATUS_OPTIONS: { value: StatusFilter; labelKey: string }[] = [
  { value: "ALL", labelKey: "common.all" },
  { value: "ACTIVE", labelKey: "users.active" },
  { value: "BANNED", labelKey: "users.banned" },
  { value: "INACTIVE", labelKey: "users.inactive" },
];

const getPrimaryRole = (user: UserResponse) => user.roles?.[0]?.name || "USER";

const getStatusTone = (status: UserResponse["status"]) => {
  if (status === "ACTIVE") return "resolved";
  if (status === "BANNED") return "rejected";
  return "investigating";
};

export function UsersPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 280);

    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await userApi.getUsers({
          search: debouncedQuery || undefined,
          role: roleFilter === "ALL" ? undefined : roleFilter,
          status: statusFilter === "ALL" ? undefined : statusFilter,
          page,
          size: PAGE_SIZE,
        });

        setUsers(response.content);
        setTotalPages(Math.max(1, response.totalPages));
        setTotalElements(response.totalElements);
      } catch (loadError) {
        setUsers([]);
        setTotalPages(1);
        setTotalElements(0);
        setError(loadError instanceof Error ? loadError.message : t("users.loadError"));
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [debouncedQuery, page, roleFilter, statusFilter, t]);

  useEffect(() => {
    setPage(1);
  }, [query, roleFilter, statusFilter]);

  const summary = useMemo(
    () => ({
      admins: users.filter((user) => user.roles?.some((role) => role.name === "ADMIN")).length,
      banned: users.filter((user) => user.status === "BANNED").length,
      verified: users.filter((user) => user.emailVerified).length,
    }),
    [users],
  );

  const showInitialLoading = loading && users.length === 0;

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">{t("users.kicker")}</p>
          <h1>{t("users.title")}</h1>
          <p>{t("users.subtitle")}</p>
        </div>
      </div>

      <div className="admin-stats">
        <article className="admin-stat-card">
          <span>{t("users.displaying")}</span>
          <strong>{users.length}</strong>
        </article>
        <article className="admin-stat-card">
          <span>{t("users.adminsOnPage")}</span>
          <strong>{summary.admins}</strong>
        </article>
        <article className="admin-stat-card">
          <span>{t("users.bannedOnPage")}</span>
          <strong>{summary.banned}</strong>
        </article>
        <article className="admin-stat-card">
          <span>{t("users.verifiedOnPage")}</span>
          <strong>{summary.verified}</strong>
        </article>
        <article className="admin-stat-card">
          <span>{t("users.totalResults")}</span>
          <strong>{totalElements}</strong>
        </article>
      </div>

      <div className="admin-toolbar">
        <input
          className="admin-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("users.searchPlaceholder")}
        />

        <div className="admin-chip-group">
          {ROLE_OPTIONS.map((option) => (
            <button
              key={option.value}
              className={`admin-chip ${roleFilter === option.value ? "active" : ""}`}
              onClick={() => setRoleFilter(option.value)}
              type="button"
            >
              {t(option.labelKey)}
            </button>
          ))}
        </div>

        <div className="admin-chip-group">
          {STATUS_OPTIONS.map((option) => (
            <button
              key={option.value}
              className={`admin-chip ${statusFilter === option.value ? "active" : ""}`}
              onClick={() => setStatusFilter(option.value)}
              type="button"
            >
              {t(option.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}

      {loading && users.length > 0 ? <div className="admin-notice success">{t("users.updating")}</div> : null}

      {showInitialLoading ? (
        <div className="admin-empty">{t("users.loading")}</div>
      ) : !loading && users.length === 0 ? (
        <div className="admin-empty">{t("users.empty")}</div>
      ) : (
        <>
          <div className="admin-table-shell">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{t("common.user")}</th>
                  <th>{t("common.email")}</th>
                  <th>{t("common.role")}</th>
                  <th>{t("common.status")}</th>
                  <th>{t("common.verified")}</th>
                  <th className="admin-table-actions">{t("common.action")}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const isAdmin = user.roles?.some((role) => role.name === "ADMIN") ?? false;

                  return (
                    <tr key={user.id}>
                      <td>
                        <div className="admin-table-user">
                          <div className="admin-user-avatar">{user.username.slice(0, 1).toUpperCase()}</div>
                          <div>
                            <strong>{user.username}</strong>
                            <span>{user.id}</span>
                          </div>
                        </div>
                      </td>
                      <td>{user.email}</td>
                      <td>
                        <span className={`admin-status ${isAdmin ? "investigating" : "resolved"}`}>{getPrimaryRole(user)}</span>
                      </td>
                      <td>
                        <span className={`admin-status ${getStatusTone(user.status)}`}>{user.status}</span>
                      </td>
                      <td>
                        <span className={`admin-status ${user.emailVerified ? "resolved" : "rejected"}`}>
                          {user.emailVerified ? t("common.yes") : t("common.no")}
                        </span>
                      </td>
                      <td className="admin-table-actions">
                        <button type="button" onClick={() => navigate(`/users/${user.id}`)}>
                          {t("common.viewDetail")}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="admin-pagination">
            <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
              {t("common.previousPage")}
            </button>
            <span>{t("common.pageOf", { page, totalPages })}</span>
            <button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages}>
              {t("common.nextPage")}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
