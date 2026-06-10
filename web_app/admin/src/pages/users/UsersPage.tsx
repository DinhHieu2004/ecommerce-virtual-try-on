import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { UserResponse } from "../../features/auth/api";
import { userApi } from "../../features/users/api";

type RoleFilter = "ALL" | "ADMIN" | "USER";
type StatusFilter = "ALL" | "ACTIVE" | "BANNED" | "INACTIVE";

const PAGE_SIZE = 8;

const ROLE_OPTIONS: { value: RoleFilter; label: string }[] = [
  { value: "ALL", label: "Tat ca" },
  { value: "ADMIN", label: "Admin" },
  { value: "USER", label: "Buyer/Seller" },
];

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "Tat ca" },
  { value: "ACTIVE", label: "Active" },
  { value: "BANNED", label: "Banned" },
  { value: "INACTIVE", label: "Inactive" },
];

const getPrimaryRole = (user: UserResponse) => user.roles?.[0]?.name || "USER";

const getStatusTone = (status: UserResponse["status"]) => {
  if (status === "ACTIVE") return "resolved";
  if (status === "BANNED") return "rejected";
  return "investigating";
};

export function UsersPage() {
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
        setError(loadError instanceof Error ? loadError.message : "Khong the tai danh sach nguoi dung.");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [debouncedQuery, page, roleFilter, statusFilter]);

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
          <p className="admin-kicker">User management</p>
          <h1>Quan ly nguoi dung</h1>
          <p>Tra cuu, loc va ban/unban tai khoan theo status thuc te cua backend.</p>
        </div>
      </div>

      <div className="admin-stats">
        <article className="admin-stat-card">
          <span>Dang hien thi</span>
          <strong>{users.length}</strong>
        </article>
        <article className="admin-stat-card">
          <span>Admin trong trang</span>
          <strong>{summary.admins}</strong>
        </article>
        <article className="admin-stat-card">
          <span>Banned trong trang</span>
          <strong>{summary.banned}</strong>
        </article>
        <article className="admin-stat-card">
          <span>Da xac minh</span>
          <strong>{summary.verified}</strong>
        </article>
        <article className="admin-stat-card">
          <span>Tong ket qua</span>
          <strong>{totalElements}</strong>
        </article>
      </div>

      <div className="admin-toolbar">
        <input
          className="admin-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Tim theo email, username, role hoac id"
        />

        <div className="admin-chip-group">
          {ROLE_OPTIONS.map((option) => (
            <button
              key={option.value}
              className={`admin-chip ${roleFilter === option.value ? "active" : ""}`}
              onClick={() => setRoleFilter(option.value)}
              type="button"
            >
              {option.label}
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
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}

      {loading && users.length > 0 ? <div className="admin-notice success">Dang cap nhat ket qua...</div> : null}

      {showInitialLoading ? (
        <div className="admin-empty">Dang tai danh sach nguoi dung...</div>
      ) : !loading && users.length === 0 ? (
        <div className="admin-empty">Khong tim thay nguoi dung phu hop.</div>
      ) : (
        <>
          <div className="admin-table-shell">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Verified</th>
                  <th className="admin-table-actions">Action</th>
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
                          {user.emailVerified ? "Yes" : "No"}
                        </span>
                      </td>
                      <td className="admin-table-actions">
                        <button type="button" onClick={() => navigate(`/users/${user.id}`)}>
                          Xem chi tiet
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
              Trang truoc
            </button>
            <span>
              Trang {page} / {totalPages}
            </span>
            <button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages}>
              Trang sau
            </button>
          </div>
        </>
      )}
    </div>
  );
}
