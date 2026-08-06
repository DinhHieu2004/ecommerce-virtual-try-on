import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useAdminAuth } from "../../context/AdminAuthContext";
import { PERMISSIONS, hasPermission } from "../../features/auth/permissions";
import type { PermissionResponse, RoleResponse } from "../../features/auth/api";
import { permissionApi, roleApi } from "../../features/roles/api";

const SYSTEM_ROLES = new Set(["USER", "ADMIN", "SELLER", "SUPER_ADMIN"]);

export function RolesPage() {
  const { t } = useTranslation();
  const { user } = useAdminAuth();
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [permissions, setPermissions] = useState<PermissionResponse[]>([]);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const canCreate = hasPermission(user, PERMISSIONS.ROLE_CREATE);
  const canDelete = hasPermission(user, PERMISSIONS.ROLE_DELETE);

  const sortedPermissions = useMemo(
    () => [...permissions].sort((left, right) => left.name.localeCompare(right.name)),
    [permissions],
  );

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const [roleList, permissionList] = await Promise.all([roleApi.getRoles(), permissionApi.getPermissions()]);
      setRoles([...roleList].sort((left, right) => left.name.localeCompare(right.name)));
      setPermissions(permissionList);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t("roles.loadError"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const togglePermission = (permission: string) => {
    setSelectedPermissions((current) =>
      current.includes(permission) ? current.filter((item) => item !== permission) : [...current, permission],
    );
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canCreate) return;

    const roleName = name.trim().toUpperCase();
    if (!roleName) {
      setError(t("roles.nameRequired"));
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setMessage(null);
      await roleApi.createRole({ name: roleName, description: description.trim(), permissions: selectedPermissions });
      setName("");
      setDescription("");
      setSelectedPermissions([]);
      setMessage(t("roles.saved"));
      await load();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : t("roles.saveError"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (role: string) => {
    if (!canDelete || SYSTEM_ROLES.has(role)) return;
    if (!window.confirm(t("roles.confirmDelete", { role }))) return;

    try {
      setError(null);
      setMessage(null);
      await roleApi.deleteRole(role);
      setMessage(t("roles.deleted"));
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : t("roles.deleteError"));
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">{t("roles.kicker")}</p>
          <h1>{t("roles.title")}</h1>
          <p>{t("roles.subtitle")}</p>
        </div>
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {message ? <div className="admin-notice success">{message}</div> : null}

      {loading ? (
        <div className="admin-empty">{t("roles.loading")}</div>
      ) : (
        <div className="admin-detail-grid">
          <section className="admin-card">
            <h3>{t("roles.list")}</h3>
            <div className="admin-table-shell">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{t("common.role")}</th>
                    <th>{t("roles.description")}</th>
                    <th>{t("roles.permissions")}</th>
                    <th className="admin-table-actions">{t("common.action")}</th>
                  </tr>
                </thead>
                <tbody>
                  {roles.map((role) => (
                    <tr key={role.name}>
                      <td>
                        <strong>{role.name}</strong>
                      </td>
                      <td>{role.description || "-"}</td>
                      <td>{role.permissions?.map((permission) => permission.name).join(", ") || "-"}</td>
                      <td className="admin-table-actions">
                        <button
                          type="button"
                          disabled={!canDelete || SYSTEM_ROLES.has(role.name)}
                          onClick={() => void handleDelete(role.name)}
                        >
                          {t("actions.delete")}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <form className="admin-card" onSubmit={handleCreate}>
            <h3>{t("roles.formTitle")}</h3>
            <p className="admin-user-subtext">{t("roles.formHint")}</p>

            <label>
              <span>{t("roles.name")}</span>
              <input value={name} onChange={(event) => setName(event.target.value)} disabled={!canCreate} />
            </label>

            <label>
              <span>{t("roles.description")}</span>
              <input value={description} onChange={(event) => setDescription(event.target.value)} disabled={!canCreate} />
            </label>

            <div className="admin-user-role-list">
              {sortedPermissions.map((permission) => (
                <button
                  className={`admin-chip ${selectedPermissions.includes(permission.name) ? "active" : ""}`}
                  disabled={!canCreate}
                  key={permission.name}
                  onClick={() => togglePermission(permission.name)}
                  type="button"
                >
                  {permission.name}
                </button>
              ))}
            </div>

            <button type="submit" disabled={!canCreate || saving}>
              {saving ? t("actions.saving") : t("roles.save")}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
