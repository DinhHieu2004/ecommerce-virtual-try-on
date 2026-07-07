import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  homeContentApi,
  type HomeContentBlockRequest,
  type HomeContentBlockResponse,
} from "../../features/notifications/api";
import { includesQuery, paginate } from "../../utils/table";

type HomeContentForm = {
  blockKey: string;
  title: string;
  subtitle: string;
  body: string;
  imageUrl: string;
  targetUrl: string;
  sortOrder: string;
};

const PAGE_SIZE = 8;

const DEFAULT_FORM: HomeContentForm = {
  blockKey: "",
  title: "",
  subtitle: "",
  body: "",
  imageUrl: "",
  targetUrl: "",
  sortOrder: "100",
};

const statusTone = (status: HomeContentBlockResponse["status"]) => {
  if (status === "ACTIVE") return "active";
  if (status === "DISABLED") return "inactive";
  return "investigating";
};

export function HomeContentPage() {
  const [items, setItems] = useState<HomeContentBlockResponse[]>([]);
  const [selected, setSelected] = useState<HomeContentBlockResponse | null>(null);
  const [form, setForm] = useState<HomeContentForm>(DEFAULT_FORM);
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
      const data = await homeContentApi.list();
      setItems(data);
      if (selected) {
        setSelected(data.find((item) => item.id === selected.id) ?? null);
      }
    } catch (loadError) {
      setItems([]);
      setError(loadError instanceof Error ? loadError.message : "Unable to load home content.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredItems = useMemo(
    () =>
      items.filter((item) =>
        includesQuery(query, item.id, item.blockKey, item.title, item.subtitle, item.body, item.targetUrl, item.status),
      ),
    [items, query],
  );
  const { currentPage, totalPages, pageItems } = useMemo(() => paginate(filteredItems, page, PAGE_SIZE), [filteredItems, page]);

  useEffect(() => {
    setPage(1);
  }, [query]);

  useEffect(() => {
    setPage(currentPage);
  }, [currentPage]);

  const startNew = () => {
    setSelected(null);
    setForm(DEFAULT_FORM);
  };

  const edit = (item: HomeContentBlockResponse) => {
    setSelected(item);
    setForm({
      blockKey: item.blockKey,
      title: item.title,
      subtitle: item.subtitle || "",
      body: item.body || "",
      imageUrl: item.imageUrl || "",
      targetUrl: item.targetUrl || "",
      sortOrder: String(item.sortOrder ?? 100),
    });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.blockKey.trim() || !form.title.trim()) {
      setError("Block key and title are required.");
      return;
    }

    const payload: HomeContentBlockRequest = {
      blockKey: form.blockKey.trim(),
      title: form.title.trim(),
      subtitle: form.subtitle || null,
      body: form.body || null,
      imageUrl: form.imageUrl || null,
      targetUrl: form.targetUrl || null,
      sortOrder: Number(form.sortOrder || 100),
    };

    try {
      setSaving(true);
      setError(null);
      setMessage(null);
      if (selected) {
        await homeContentApi.update(selected.id, payload);
        setMessage("Home content updated.");
      } else {
        await homeContentApi.create(payload);
        setMessage("Home content created.");
      }
      await load();
      startNew();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to save home content.");
    } finally {
      setSaving(false);
    }
  };

  const activate = async (item: HomeContentBlockResponse) => {
    await homeContentApi.activate(item.id);
    setMessage("Home content activated.");
    await load();
  };

  const deactivate = async (item: HomeContentBlockResponse) => {
    await homeContentApi.deactivate(item.id);
    setMessage("Home content paused.");
    await load();
  };

  const remove = async (item: HomeContentBlockResponse) => {
    if (!window.confirm("Delete this home content block?")) return;
    await homeContentApi.delete(item.id);
    if (selected?.id === item.id) startNew();
    setMessage("Home content deleted.");
    await load();
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">Homepage</p>
          <h1>Home Content</h1>
          <p>Manage buyer homepage collections, story, and philosophy blocks.</p>
        </div>
      </div>

      <div className="admin-toolbar">
        <input
          className="admin-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search home content..."
        />
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {message ? <div className="admin-notice success">{message}</div> : null}

      <div className="admin-detail-grid">
        <div className="admin-card admin-detail-panel">
          <div className="admin-detail-head">
            <div>
              <h3 style={{ margin: 0 }}>{selected ? "Update block" : "Create block"}</h3>
              <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>
                Suggested keys: collection-1, collection-2, collection-3, story, philosophy.
              </p>
            </div>
            <button type="button" onClick={startNew}>Reset</button>
          </div>

          <form className="admin-detail-stack" onSubmit={submit}>
            <label>
              <span className="admin-detail-label">Block key</span>
              <input value={form.blockKey} onChange={(event) => setForm((current) => ({ ...current, blockKey: event.target.value }))} />
            </label>
            <label>
              <span className="admin-detail-label">Title</span>
              <input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
            </label>
            <label>
              <span className="admin-detail-label">Subtitle</span>
              <input value={form.subtitle} onChange={(event) => setForm((current) => ({ ...current, subtitle: event.target.value }))} />
            </label>
            <label>
              <span className="admin-detail-label">Body</span>
              <textarea rows={5} value={form.body} onChange={(event) => setForm((current) => ({ ...current, body: event.target.value }))} />
            </label>
            <label>
              <span className="admin-detail-label">Image URL</span>
              <input value={form.imageUrl} onChange={(event) => setForm((current) => ({ ...current, imageUrl: event.target.value }))} />
            </label>
            <label>
              <span className="admin-detail-label">Target URL</span>
              <input value={form.targetUrl} onChange={(event) => setForm((current) => ({ ...current, targetUrl: event.target.value }))} />
            </label>
            <label>
              <span className="admin-detail-label">Sort order</span>
              <input type="number" value={form.sortOrder} onChange={(event) => setForm((current) => ({ ...current, sortOrder: event.target.value }))} />
            </label>
            <button type="submit" disabled={saving}>{saving ? "Saving..." : selected ? "Update" : "Create"}</button>
          </form>
        </div>

        <div className="admin-card admin-detail-panel">
          <div className="admin-detail-head">
            <div>
              <h3 style={{ margin: 0 }}>Content blocks</h3>
              <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>Active blocks appear on the buyer home page.</p>
            </div>
            <button type="button" onClick={() => void load()}>Refresh</button>
          </div>

          {loading ? (
            <div className="admin-empty">Loading home content...</div>
          ) : filteredItems.length === 0 ? (
            <div className="admin-empty">No home content yet.</div>
          ) : (
            <>
              <div className="admin-table-shell">
                <table className="admin-table admin-table-compact">
                  <thead>
                    <tr>
                      <th>Block</th>
                      <th>Status</th>
                      <th>Order</th>
                      <th className="admin-table-actions">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageItems.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="admin-table-user">
                            <div className="admin-user-avatar">H</div>
                            <div>
                              <strong>{item.title}</strong>
                              <span>{item.blockKey}</span>
                            </div>
                          </div>
                        </td>
                        <td><span className={`admin-status ${statusTone(item.status)}`}>{item.status}</span></td>
                        <td>{item.sortOrder ?? 100}</td>
                        <td className="admin-table-actions">
                          <button type="button" onClick={() => edit(item)}>Edit</button>
                          <button type="button" onClick={() => void activate(item)}>Activate</button>
                          <button type="button" onClick={() => void deactivate(item)}>Pause</button>
                          <button type="button" onClick={() => void remove(item)}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="admin-pagination">
                <span>Page {currentPage} / {totalPages} · {filteredItems.length} block(s)</span>
                <div className="admin-pagination-actions">
                  <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={currentPage <= 1}>Previous</button>
                  <button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={currentPage >= totalPages}>Next</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
