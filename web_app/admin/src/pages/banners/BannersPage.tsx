import { useEffect, useMemo, useState, type FormEvent } from "react";
import { bannerApi, type BannerRequest, type BannerResponse } from "../../features/notifications/api";
import { includesQuery, paginate } from "../../utils/table";

type BannerFormState = {
  imageUrl: string;
  targetUrl: string;
};

const PAGE_SIZE = 8;

const DEFAULT_FORM: BannerFormState = {
  imageUrl: "",
  targetUrl: "",
};

const STATUS_LABELS: Record<BannerResponse["status"], string> = {
  DRAFT: "Nháp",
  ACTIVE: "Đang hiển thị",
  DISABLED: "Tắt",
};

const statusTone = (status: BannerResponse["status"]) => {
  if (status === "ACTIVE") return "active";
  if (status === "DISABLED") return "inactive";
  return "investigating";
};

export function BannersPage() {
  const [items, setItems] = useState<BannerResponse[]>([]);
  const [selected, setSelected] = useState<BannerResponse | null>(null);
  const [form, setForm] = useState<BannerFormState>(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await bannerApi.list();
      setItems(data);
      if (selected) {
        setSelected(data.find((item) => item.id === selected.id) ?? null);
      }
    } catch (loadError) {
      setItems([]);
      setError(loadError instanceof Error ? loadError.message : "Khong the tai danh sach banner.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredItems = useMemo(
    () => items.filter((item) => includesQuery(query, item.id, item.imageUrl, item.targetUrl, item.status, item.createdAt)),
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

  const edit = (item: BannerResponse) => {
    setSelected(item);
    setForm({
      imageUrl: item.imageUrl,
      targetUrl: item.targetUrl || "",
    });
  };

  const uploadImage = async (file?: File | null) => {
    if (!file) return;
    try {
      setUploadingImage(true);
      setError(null);
      const uploadedUrl = await bannerApi.uploadImage(file);
      setForm((current) => ({ ...current, imageUrl: uploadedUrl }));
      setMessage("Da upload anh banner.");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Khong the upload anh.");
    } finally {
      setUploadingImage(false);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form.imageUrl.trim().length === 0) {
      setError("Vui long upload anh banner.");
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setMessage(null);
      const payload: BannerRequest = {
        imageUrl: form.imageUrl,
        targetUrl: form.targetUrl || null,
      };

      if (selected) {
        await bannerApi.update(selected.id, payload);
        setMessage("Da cap nhat banner.");
      } else {
        await bannerApi.create(payload);
        setMessage("Da tao banner.");
      }

      await load();
      startNew();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Khong the luu banner.");
    } finally {
      setSaving(false);
    }
  };

  const activate = async (item: BannerResponse) => {
    try {
      setError(null);
      setMessage(null);
      await bannerApi.activate(item.id);
      setMessage("Da kich hoat banner.");
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Khong the kich hoat banner.");
    }
  };

  const deactivate = async (item: BannerResponse) => {
    try {
      setError(null);
      setMessage(null);
      await bannerApi.deactivate(item.id);
      setMessage("Da tam dung banner.");
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Khong the tam dung banner.");
    }
  };

  const remove = async (item: BannerResponse) => {
    if (!window.confirm("Xoa banner nay?")) return;

    try {
      setError(null);
      setMessage(null);
      await bannerApi.delete(item.id);
      if (selected?.id === item.id) startNew();
      setMessage("Da xoa banner.");
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Khong the xoa banner.");
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">Content management</p>
          <h1>Banners</h1>
          <p>Banner la entity rieng, chi luu anh va target URL.</p>
        </div>
      </div>

      <div className="admin-toolbar">
        <input
          className="admin-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Tim theo image, target URL hoac trang thai"
        />
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {message ? <div className="admin-notice success">{message}</div> : null}

      <div className="admin-detail-grid">
        <div className="admin-card admin-detail-panel">
          <div className="admin-detail-head">
            <div>
              <h3 style={{ margin: 0 }}>{selected ? "Cap nhat banner" : "Tao banner moi"}</h3>
              <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>Banner khong co tieu de, khong co noi dung.</p>
            </div>
            <button type="button" onClick={startNew}>
              Lam moi
            </button>
          </div>

          <form className="admin-detail-stack" onSubmit={submit}>
            <label>
              <span className="admin-detail-label">Upload anh</span>
              <input type="file" accept="image/*" onChange={(event) => void uploadImage(event.target.files?.[0] ?? null)} />
            </label>
            <label>
              <span className="admin-detail-label">Image URL</span>
              <input value={form.imageUrl} onChange={(event) => setForm((current) => ({ ...current, imageUrl: event.target.value }))} />
            </label>
            <label>
              <span className="admin-detail-label">Target URL</span>
              <input value={form.targetUrl} onChange={(event) => setForm((current) => ({ ...current, targetUrl: event.target.value }))} />
            </label>
            {form.imageUrl ? (
              <div className="admin-image-preview">
                <img src={form.imageUrl} alt="Banner preview" />
              </div>
            ) : null}
            <button type="submit" disabled={saving || uploadingImage}>
              {saving ? "Dang luu..." : uploadingImage ? "Dang upload..." : selected ? "Cap nhat" : "Tao moi"}
            </button>
          </form>
        </div>

        <div className="admin-card admin-detail-panel">
          <div className="admin-detail-head">
            <div>
              <h3 style={{ margin: 0 }}>Danh sach banner</h3>
              <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>Banner active se hien o buyer home.</p>
            </div>
            <button type="button" onClick={() => void load()}>
              Tai lai
            </button>
          </div>

          {loading ? (
            <div className="admin-empty">Dang tai banner...</div>
          ) : filteredItems.length === 0 ? (
            <div className="admin-empty">Chua co banner nao.</div>
          ) : (
            <>
              <div className="admin-table-shell">
                <table className="admin-table admin-table-compact">
                  <thead>
                    <tr>
                      <th>Anh</th>
                      <th>Trang thai</th>
                      <th>Ngay tao</th>
                      <th className="admin-table-actions">Thao tac</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageItems.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="admin-media-cell">
                            <div className="admin-media-thumb">
                              <img src={item.imageUrl} alt="Banner" />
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
