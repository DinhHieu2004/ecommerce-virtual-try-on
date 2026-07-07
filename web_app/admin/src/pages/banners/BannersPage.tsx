import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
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

const STATUS_LABEL_KEYS: Record<BannerResponse["status"], string> = {
  DRAFT: "statusLabels.draft",
  ACTIVE: "statusLabels.active",
  DISABLED: "statusLabels.disabled",
};

const statusTone = (status: BannerResponse["status"]) => {
  if (status === "ACTIVE") return "active";
  if (status === "DISABLED") return "inactive";
  return "investigating";
};

export function BannersPage() {
  const { t } = useTranslation();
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
      setError(loadError instanceof Error ? loadError.message : t("banners.loadError"));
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
      setMessage(t("banners.uploadSuccess"));
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : t("banners.uploadError"));
    } finally {
      setUploadingImage(false);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form.imageUrl.trim().length === 0) {
      setError(t("banners.imageRequired"));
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
        setMessage(t("banners.updated"));
      } else {
        await bannerApi.create(payload);
        setMessage(t("banners.created"));
      }

      await load();
      startNew();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t("banners.saveError"));
    } finally {
      setSaving(false);
    }
  };

  const activate = async (item: BannerResponse) => {
    try {
      setError(null);
      setMessage(null);
      await bannerApi.activate(item.id);
      setMessage(t("banners.activated"));
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : t("banners.activateError"));
    }
  };

  const deactivate = async (item: BannerResponse) => {
    try {
      setError(null);
      setMessage(null);
      await bannerApi.deactivate(item.id);
      setMessage(t("banners.paused"));
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : t("banners.pauseError"));
    }
  };

  const remove = async (item: BannerResponse) => {
    if (!window.confirm(t("banners.confirmDelete"))) return;

    try {
      setError(null);
      setMessage(null);
      await bannerApi.delete(item.id);
      if (selected?.id === item.id) startNew();
      setMessage(t("banners.deleted"));
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : t("banners.deleteError"));
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">{t("banners.kicker")}</p>
          <h1>{t("banners.title")}</h1>
          <p>{t("banners.subtitle")}</p>
        </div>
      </div>

      <div className="admin-toolbar">
        <input
          className="admin-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("banners.searchPlaceholder")}
        />
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {message ? <div className="admin-notice success">{message}</div> : null}

      <div className="admin-detail-grid">
        <div className="admin-card admin-detail-panel">
          <div className="admin-detail-head">
            <div>
              <h3 style={{ margin: 0 }}>{selected ? t("banners.editTitle") : t("banners.createTitle")}</h3>
              <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>{t("banners.formSubtitle")}</p>
            </div>
            <button type="button" onClick={startNew}>
              {t("actions.reset")}
            </button>
          </div>

          <form className="admin-detail-stack" onSubmit={submit}>
            <label>
              <span className="admin-detail-label">{t("banners.uploadImage")}</span>
              <input type="file" accept="image/*" onChange={(event) => void uploadImage(event.target.files?.[0] ?? null)} />
            </label>
            <label>
              <span className="admin-detail-label">{t("banners.imageUrl")}</span>
              <input value={form.imageUrl} onChange={(event) => setForm((current) => ({ ...current, imageUrl: event.target.value }))} />
            </label>
            <label>
              <span className="admin-detail-label">{t("banners.targetUrl")}</span>
              <input value={form.targetUrl} onChange={(event) => setForm((current) => ({ ...current, targetUrl: event.target.value }))} />
            </label>
            {form.imageUrl ? (
              <div className="admin-image-preview">
                <img src={form.imageUrl} alt={t("banners.previewAlt")} />
              </div>
            ) : null}
            <button type="submit" disabled={saving || uploadingImage}>
              {saving ? t("actions.saving") : uploadingImage ? t("actions.uploading") : selected ? t("actions.update") : t("actions.create")}
            </button>
          </form>
        </div>

        <div className="admin-card admin-detail-panel">
          <div className="admin-detail-head">
            <div>
              <h3 style={{ margin: 0 }}>{t("banners.listTitle")}</h3>
              <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>{t("banners.listSubtitle")}</p>
            </div>
            <button type="button" onClick={() => void load()}>
              {t("common.refresh")}
            </button>
          </div>

          {loading ? (
            <div className="admin-empty">{t("banners.loading")}</div>
          ) : filteredItems.length === 0 ? (
            <div className="admin-empty">{t("banners.empty")}</div>
          ) : (
            <>
              <div className="admin-table-shell">
                <table className="admin-table admin-table-compact">
                  <thead>
                    <tr>
                      <th>{t("banners.image")}</th>
                      <th>{t("common.status")}</th>
                      <th>{t("banners.createdAt")}</th>
                      <th className="admin-table-actions">{t("common.action")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageItems.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="admin-media-cell">
                            <div className="admin-media-thumb">
                              <img src={item.imageUrl} alt={t("banners.imageAlt")} />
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
                <span>{t("banners.pageSummary", { page: currentPage, totalPages, count: filteredItems.length })}</span>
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
