import { useEffect, useMemo, useState, type FormEvent } from "react";
import { includesQuery, paginate } from "../../utils/table";
import { notificationApi, type NotificationMessageRequest, type NotificationMessageResponse } from "../../features/notifications/api";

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

const STATUS_LABELS: Record<NotificationMessageResponse["status"], string> = {
  DRAFT: "Nháp",
  ACTIVE: "Đang hiển thị",
  DISABLED: "Tắt",
};

const statusTone = (status: NotificationMessageResponse["status"]) => {
  if (status === "ACTIVE") return "active";
  if (status === "DISABLED") return "inactive";
  return "investigating";
};

export function NotificationsPage() {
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
      setError(loadError instanceof Error ? loadError.message : "Khong the tai danh sach thong bao.");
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
      setError("Vui long nhap tieu de va noi dung.");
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
        setMessage("Da cap nhat thong bao.");
      } else {
        await notificationApi.create(payload);
        setMessage("Da tao thong bao.");
      }

      await load();
      startNew();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Khong the luu thong bao.");
    } finally {
      setSaving(false);
    }
  };

  const activate = async (item: NotificationMessageResponse) => {
    try {
      setError(null);
      setMessage(null);
      await notificationApi.activate(item.id);
      setMessage("Da kich hoat thong bao.");
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Khong the kich hoat thong bao.");
    }
  };

  const deactivate = async (item: NotificationMessageResponse) => {
    try {
      setError(null);
      setMessage(null);
      await notificationApi.deactivate(item.id);
      setMessage("Da tam dung thong bao.");
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Khong the tam dung thong bao.");
    }
  };

  const remove = async (item: NotificationMessageResponse) => {
    if (!window.confirm("Xoa thong bao nay?")) return;

    try {
      setError(null);
      setMessage(null);
      await notificationApi.delete(item.id);
      if (selected?.id === item.id) startNew();
      setMessage("Da xoa thong bao.");
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Khong the xoa thong bao.");
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">Content management</p>
          <h1>Notifications</h1>
          <p>Quan ly thong bao he thong, tach rieng khoi banner.</p>
        </div>
      </div>

      <div className="admin-toolbar">
        <input
          className="admin-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Tim theo tieu de, noi dung, url hoac trang thai"
        />
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {message ? <div className="admin-notice success">{message}</div> : null}

      <div className="admin-detail-grid">
        <div className="admin-card admin-detail-panel">
          <div className="admin-detail-head">
            <div>
              <h3 style={{ margin: 0 }}>{selected ? "Cap nhat thong bao" : "Tao thong bao moi"}</h3>
              <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>Chi giu tieu de, noi dung va target URL.</p>
            </div>
            <button type="button" onClick={startNew}>
              Lam moi
            </button>
          </div>

          <form className="admin-detail-stack" onSubmit={submit}>
            <label>
              <span className="admin-detail-label">Tieu de</span>
              <input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
            </label>
            <label>
              <span className="admin-detail-label">Noi dung</span>
              <textarea rows={4} value={form.body} onChange={(event) => setForm((current) => ({ ...current, body: event.target.value }))} />
            </label>
            <label>
              <span className="admin-detail-label">Target URL</span>
              <input value={form.targetUrl} onChange={(event) => setForm((current) => ({ ...current, targetUrl: event.target.value }))} />
            </label>
            <button type="submit" disabled={saving}>
              {saving ? "Dang luu..." : selected ? "Cap nhat" : "Tao moi"}
            </button>
          </form>
        </div>

        <div className="admin-card admin-detail-panel">
          <div className="admin-detail-head">
            <div>
              <h3 style={{ margin: 0 }}>Danh sach thong bao</h3>
              <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>Khong con banner o day.</p>
            </div>
            <button type="button" onClick={() => void load()}>
              Tai lai
            </button>
          </div>

          {loading ? (
            <div className="admin-empty">Dang tai thong bao...</div>
          ) : filteredItems.length === 0 ? (
            <div className="admin-empty">Chua co thong bao nao.</div>
          ) : (
            <>
              <div className="admin-table-shell">
                <table className="admin-table admin-table-compact">
                  <thead>
                    <tr>
                      <th>Tieu de</th>
                      <th>Trang thai</th>
                      <th>Ngay tao</th>
                      <th className="admin-table-actions">Thao tac</th>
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
                          <span className={`admin-status ${statusTone(item.status)}`}>{STATUS_LABELS[item.status]}</span>
                        </td>
                        <td>{item.createdAt.slice(0, 10)}</td>
                        <td className="admin-table-actions">
                          <button type="button" onClick={() => edit(item)}>
                            Sua
                          </button>
                          <button type="button" onClick={() => void activate(item)}>
                            Kich hoat
                          </button>
                          <button type="button" onClick={() => void deactivate(item)}>
                            Tam dung
                          </button>
                          <button type="button" onClick={() => void remove(item)}>
                            Xoa
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="admin-pagination">
                <span>
                  Trang {currentPage} / {totalPages} - {filteredItems.length} muc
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
      </div>
    </div>
  );
}
