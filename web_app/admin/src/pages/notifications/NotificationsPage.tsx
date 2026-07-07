import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { notificationApi, type NotificationMessageRequest, type NotificationMessageResponse } from "../../features/notifications/api";
import { includesQuery, paginate } from "../../utils/table";

type NotificationFormState = {
  title: string;
  body: string;
  targetUrl: string;
};

const PAGE_SIZE = 8;

const DEFAULT_FORM: NotificationFormState = {
  title: "",
  body: "",
  targetUrl: "",
};

const STATUS_LABEL_KEYS: Record<NotificationMessageResponse["status"], string> = {
  DRAFT: "statusLabels.draft",
  ACTIVE: "statusLabels.active",
  DISABLED: "statusLabels.disabled",
};

const statusTone = (status: NotificationMessageResponse["status"]) => {
  if (status === "ACTIVE") return "active";
  if (status === "DISABLED") return "inactive";
  return "investigating";
};

export function NotificationsPage() {
  const { t } = useTranslation();
  const [items, setItems] = useState<NotificationMessageResponse[]>([]);
  const [selected, setSelected] = useState<NotificationMessageResponse | null>(null);
  const [form, setForm] = useState<NotificationFormState>(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await notificationApi.list();
      setItems(data);
      if (selected) {
        setSelected(data.find((item) => item.id === selected.id) ?? null);
      }
    } catch (loadError) {
      setItems([]);
      setError(loadError instanceof Error ? loadError.message : t("notifications.loadError"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredItems = useMemo(
    () => items.filter((item) => includesQuery(query, item.id, item.title, item.body, item.targetUrl, item.status, item.createdAt)),
    [items, query],
  );

  const { currentPage, totalPages, pageItems } = useMemo(() => paginate(filteredItems, page, PAGE_SIZE), [filteredItems, page]);

  useEffect(() => {
    setPage(1);
  }, [query]);

  useEffect(() => {
    setPage(currentPage);
  }, [currentPage, totalPages]);

  const startNew = () => {
    setSelected(null);
    setForm(DEFAULT_FORM);
  };

  const edit = (item: NotificationMessageResponse) => {
    setSelected(item);
    setForm({
      title: item.title,
      body: item.body,
      targetUrl: item.targetUrl || "",
    });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form.title.trim().length === 0 || form.body.trim().length === 0) {
      setError(t("notifications.required"));
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setMessage(null);
      const payload: NotificationMessageRequest = {
        title: form.title,
        body: form.body,
        targetUrl: form.targetUrl || null,
      };

      if (selected) {
        await notificationApi.update(selected.id, payload);
        setMessage(t("notifications.updated"));
      } else {
        await notificationApi.create(payload);
        setMessage(t("notifications.created"));
      }

      await load();
      startNew();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t("notifications.saveError"));
    } finally {
      setSaving(false);
    }
  };

  const activate = async (item: NotificationMessageResponse) => {
    try {
      setError(null);
      setMessage(null);
      await notificationApi.activate(item.id);
      setMessage(t("notifications.activated"));
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : t("notifications.activateError"));
    }
  };

  const deactivate = async (item: NotificationMessageResponse) => {
    try {
      setError(null);
      setMessage(null);
      await notificationApi.deactivate(item.id);
      setMessage(t("notifications.paused"));
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : t("notifications.pauseError"));
    }
  };

  const remove = async (item: NotificationMessageResponse) => {
    if (!window.confirm(t("notifications.confirmDelete"))) return;

    try {
      setError(null);
      setMessage(null);
      await notificationApi.delete(item.id);
      if (selected?.id === item.id) startNew();
      setMessage(t("notifications.deleted"));
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : t("notifications.deleteError"));
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">{t("notifications.kicker")}</p>
          <h1>{t("notifications.title")}</h1>
          <p>{t("notifications.subtitle")}</p>
        </div>
      </div>

      <div className="admin-toolbar">
        <input
          className="admin-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("notifications.searchPlaceholder")}
        />
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {message ? <div className="admin-notice success">{message}</div> : null}

      <div className="admin-detail-grid">
        <div className="admin-card admin-detail-panel">
          <div className="admin-detail-head">
            <div>
              <h3 style={{ margin: 0 }}>{selected ? t("notifications.editTitle") : t("notifications.createTitle")}</h3>
              <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>{t("notifications.formSubtitle")}</p>
            </div>
            <button type="button" onClick={startNew}>
              {t("actions.reset")}
            </button>
          </div>

          <form className="admin-detail-stack" onSubmit={submit}>
            <label>
              <span className="admin-detail-label">{t("notifications.titleLabel")}</span>
              <input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
            </label>
            <label>
              <span className="admin-detail-label">{t("notifications.bodyLabel")}</span>
              <textarea rows={4} value={form.body} onChange={(event) => setForm((current) => ({ ...current, body: event.target.value }))} />
            </label>
            <label>
              <span className="admin-detail-label">{t("notifications.targetUrl")}</span>
              <input value={form.targetUrl} onChange={(event) => setForm((current) => ({ ...current, targetUrl: event.target.value }))} />
            </label>
            <button type="submit" disabled={saving}>
              {saving ? t("actions.saving") : selected ? t("actions.update") : t("actions.create")}
            </button>
          </form>
        </div>

        <div className="admin-card admin-detail-panel">
          <div className="admin-detail-head">
            <div>
              <h3 style={{ margin: 0 }}>{t("notifications.listTitle")}</h3>
              <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>{t("notifications.listSubtitle")}</p>
            </div>
            <button type="button" onClick={() => void load()}>
              {t("common.refresh")}
            </button>
          </div>

          {loading ? (
            <div className="admin-empty">{t("notifications.loading")}</div>
          ) : filteredItems.length === 0 ? (
            <div className="admin-empty">{t("notifications.empty")}</div>
          ) : (
            <>
              <div className="admin-table-shell">
                <table className="admin-table admin-table-compact">
                  <thead>
                    <tr>
                      <th>{t("notifications.titleLabel")}</th>
                      <th>{t("common.status")}</th>
                      <th>{t("notifications.createdAt")}</th>
                      <th className="admin-table-actions">{t("common.action")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageItems.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="admin-table-user">
                            <div className="admin-user-avatar">N</div>
                            <div>
                              <strong>{item.title}</strong>
                              <span>{item.id}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`admin-status ${statusTone(item.status)}`}>{t(STATUS_LABEL_KEYS[item.status])}</span>
                        </td>
                        <td>{item.createdAt.slice(0, 10)}</td>
                        <td className="admin-table-actions">
                          <button type="button" onClick={() => edit(item)}>
                            {t("actions.edit")}
                          </button>
                          <button type="button" onClick={() => void activate(item)}>
                            {t("actions.activate")}
                          </button>
                          <button type="button" onClick={() => void deactivate(item)}>
                            {t("actions.pause")}
                          </button>
                          <button type="button" onClick={() => void remove(item)}>
                            {t("actions.delete")}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="admin-pagination">
                <span>{t("notifications.pageSummary", { page: currentPage, totalPages, count: filteredItems.length })}</span>
                <div className="admin-pagination-actions">
                  <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={currentPage <= 1}>
                    {t("common.previousPage")}
                  </button>
                  <button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={currentPage >= totalPages}>
                    {t("common.nextPage")}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
