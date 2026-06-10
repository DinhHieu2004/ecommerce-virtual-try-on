import { useEffect, useMemo, useState, type FormEvent } from "react";
import { promotionApi, type PromotionResponse, type PromotionUpsertRequest } from "../../features/promotions/api";
import { formatLocalDatetime, isValidLocalDatetimeRange, toApiInstant } from "../../utils/datetime";
import { includesQuery, paginate } from "../../utils/table";

type PromotionTypeFilter = "NORMAL" | "FLASH_SALE";
type PromotionStatusFilter = "ALL" | "DRAFT" | "SCHEDULED" | "ACTIVE" | "DISABLED";
const PAGE_SIZE = 8;

type PromotionFormState = {
  name: string;
  description: string;
  discountType: PromotionUpsertRequest["discountType"];
  discountValue: number;
  startTime: string;
  endTime: string;
  perUserLimit: number;
  productId: string;
  variantId: string;
  originalPrice: number;
  stockLimit: number;
};

const DEFAULT_FORM: PromotionFormState = {
  name: "",
  description: "",
  discountType: "PERCENTAGE",
  discountValue: 10,
  startTime: "",
  endTime: "",
  perUserLimit: 1,
  productId: "",
  variantId: "",
  originalPrice: 0,
  stockLimit: 1,
};

const TYPE_LABELS: Record<PromotionTypeFilter, string> = {
  NORMAL: "Giam gia toan san",
  FLASH_SALE: "Flash sale",
};

const STATUS_OPTIONS: PromotionStatusFilter[] = ["ALL", "DRAFT", "SCHEDULED", "ACTIVE", "DISABLED"];

export function PromotionsPage() {
  const [typeFilter, setTypeFilter] = useState<PromotionTypeFilter>("NORMAL");
  const [statusFilter, setStatusFilter] = useState<PromotionStatusFilter>("ALL");
  const [promotions, setPromotions] = useState<PromotionResponse[]>([]);
  const [selected, setSelected] = useState<PromotionResponse | null>(null);
  const [form, setForm] = useState<PromotionFormState>(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const canSubmit =
    form.name.trim().length > 0 &&
    form.discountValue > 0 &&
    form.startTime.trim().length > 0 &&
    form.endTime.trim().length > 0 &&
    form.productId.trim().length > 0 &&
    form.variantId.trim().length > 0 &&
    form.originalPrice > 0 &&
    isValidLocalDatetimeRange(form.startTime, form.endTime);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await promotionApi.list({
        type: typeFilter,
        status: statusFilter === "ALL" ? undefined : statusFilter,
      });
      setPromotions(data);
      if (selected && !data.some((item) => item.promotionId === selected.promotionId)) {
        setSelected(null);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Khong the tai danh sach discount.");
      setPromotions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeFilter, statusFilter]);

  const counts = useMemo(
    () => ({
      total: promotions.length,
      active: promotions.filter((item) => item.status === "ACTIVE").length,
      scheduled: promotions.filter((item) => item.status === "SCHEDULED").length,
    }),
    [promotions],
  );

  const filteredPromotions = useMemo(
    () =>
      promotions.filter((promotion) =>
        includesQuery(
          query,
          promotion.promotionId,
          promotion.name,
          promotion.description,
          promotion.type,
          promotion.status,
          promotion.discountType,
          promotion.discountValue,
          promotion.items.length,
        ),
      ),
    [promotions, query],
  );

  const { currentPage, totalPages, pageItems } = useMemo(
    () => paginate(filteredPromotions, page, PAGE_SIZE),
    [filteredPromotions, page],
  );

  useEffect(() => {
    setPage(1);
  }, [typeFilter, statusFilter, query]);

  useEffect(() => {
    setPage(currentPage);
  }, [currentPage, totalPages]);

  const startNew = () => {
    setSelected(null);
    setForm(DEFAULT_FORM);
  };

  const edit = (promotion: PromotionResponse) => {
    setSelected(promotion);
    setForm({
      name: promotion.name,
      description: promotion.description || "",
      discountType: promotion.discountType,
      discountValue: promotion.discountValue,
      startTime: formatLocalDatetime(promotion.startTime),
      endTime: formatLocalDatetime(promotion.endTime),
      perUserLimit: promotion.perUserLimit || 1,
      productId: promotion.items[0]?.productId || "",
      variantId: promotion.items[0]?.variantId || "",
      originalPrice: promotion.items[0]?.originalPrice || 0,
      stockLimit: promotion.items[0]?.stockLimit || 1,
    });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError(null);
      setMessage(null);

      const payload: PromotionUpsertRequest = {
        type: typeFilter,
        discountType: form.discountType,
        discountValue: form.discountValue,
        startTime: toApiInstant(form.startTime),
        endTime: toApiInstant(form.endTime),
        name: form.name,
        description: form.description,
        perUserLimit: form.perUserLimit,
        items: [
          {
            productId: form.productId,
            variantId: form.variantId,
            originalPrice: form.originalPrice,
            stockLimit: typeFilter === "FLASH_SALE" ? form.stockLimit : undefined,
          },
        ],
      };

      if (selected) {
        await promotionApi.update(selected.promotionId, payload);
        setMessage("Da cap nhat discount.");
      } else {
        await promotionApi.create(payload);
        setMessage("Da tao discount.");
      }

      await load();
      startNew();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Khong the luu discount.");
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async (promotion: PromotionResponse) => {
    try {
      setError(null);
      setMessage(null);
      await promotionApi.deactivate(promotion.promotionId);
      setMessage("Da tam dung discount.");
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Khong the tam dung discount.");
    }
  };

  const activate = async (promotion: PromotionResponse) => {
    try {
      setError(null);
      setMessage(null);
      await promotionApi.activate(promotion.promotionId);
      setMessage("Da kich hoat discount.");
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Khong the kich hoat discount.");
    }
  };

  const remove = async (promotion: PromotionResponse) => {
    if (!window.confirm("Xoa discount nay?")) {
      return;
    }
    try {
      setError(null);
      setMessage(null);
      await promotionApi.delete(promotion.promotionId);
      setMessage("Da xoa discount.");
      if (selected?.promotionId === promotion.promotionId) {
        startNew();
      }
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Khong the xoa discount.");
    }
  };

  const visibleLabel = TYPE_LABELS[typeFilter];

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">Promotion management</p>
          <h1>{visibleLabel}</h1>
          <p>Bang danh sach va panel chi tiet gon nhe, khong tron card lon.</p>
        </div>
      </div>

      <div className="admin-stats">
        <article className="admin-stat-card">
          <span>Tong</span>
          <strong>{counts.total}</strong>
        </article>
        <article className="admin-stat-card">
          <span>Active</span>
          <strong>{counts.active}</strong>
        </article>
        <article className="admin-stat-card">
          <span>Scheduled</span>
          <strong>{counts.scheduled}</strong>
        </article>
      </div>

      <div className="admin-toolbar">
        <div className="admin-chip-group">
          {(["NORMAL", "FLASH_SALE"] as PromotionTypeFilter[]).map((item) => (
            <button
              key={item}
              className={`admin-chip ${typeFilter === item ? "active" : ""}`}
              onClick={() => {
                setTypeFilter(item);
                startNew();
              }}
              type="button"
            >
              {TYPE_LABELS[item]}
            </button>
          ))}
        </div>

        <div className="admin-chip-group">
          {STATUS_OPTIONS.map((item) => (
            <button
              key={item}
              className={`admin-chip ${statusFilter === item ? "active" : ""}`}
              onClick={() => setStatusFilter(item)}
              type="button"
            >
              {item === "ALL" ? "Tat ca" : item}
            </button>
          ))}
        </div>

        <input
          className="admin-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Tim theo ten, mo ta, loai, trang thai hoac id"
        />
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {message ? <div className="admin-notice success">{message}</div> : null}

      <div className="admin-detail-grid">
        <div className="admin-card admin-detail-panel">
          <div className="admin-detail-head">
            <div>
              <h3 style={{ margin: 0 }}>{selected ? "Cap nhat discount" : "Tao discount moi"}</h3>
              <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>{visibleLabel}</p>
            </div>
            <button type="button" onClick={startNew}>
              Reset
            </button>
          </div>

          <form className="admin-detail-stack" onSubmit={submit}>
            <label>
              <span className="admin-detail-label">Name</span>
              <input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
            </label>
            <label>
              <span className="admin-detail-label">Description</span>
              <textarea
                rows={3}
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              />
            </label>
            <div className="admin-detail-meta">
              <label>
                <span className="admin-detail-label">Discount type</span>
                <select
                  value={form.discountType}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, discountType: event.target.value as PromotionFormState["discountType"] }))
                  }
                >
                  <option value="PERCENTAGE">PERCENTAGE</option>
                  <option value="FIXED_AMOUNT">FIXED_AMOUNT</option>
                </select>
              </label>
              <label>
                <span className="admin-detail-label">Discount value</span>
                <input
                  type="number"
                  value={form.discountValue}
                  onChange={(event) => setForm((current) => ({ ...current, discountValue: Number(event.target.value) }))}
                />
              </label>
            </div>
            <div className="admin-detail-meta">
              <label>
                <span className="admin-detail-label">Start time</span>
                <input
                  type="datetime-local"
                  value={form.startTime}
                  onChange={(event) => setForm((current) => ({ ...current, startTime: event.target.value }))}
                />
              </label>
              <label>
                <span className="admin-detail-label">End time</span>
                <input
                  type="datetime-local"
                  value={form.endTime}
                  onChange={(event) => setForm((current) => ({ ...current, endTime: event.target.value }))}
                />
              </label>
            </div>
            <div className="admin-detail-meta">
              <label>
                <span className="admin-detail-label">Product ID</span>
                <input value={form.productId} onChange={(event) => setForm((current) => ({ ...current, productId: event.target.value }))} />
              </label>
              <label>
                <span className="admin-detail-label">Variant ID</span>
                <input value={form.variantId} onChange={(event) => setForm((current) => ({ ...current, variantId: event.target.value }))} />
              </label>
            </div>
            <div className="admin-detail-meta">
              <label>
                <span className="admin-detail-label">Original price</span>
                <input
                  type="number"
                  value={form.originalPrice}
                  onChange={(event) => setForm((current) => ({ ...current, originalPrice: Number(event.target.value) }))}
                />
              </label>
              <label>
                <span className="admin-detail-label">Per user limit</span>
                <input
                  type="number"
                  value={form.perUserLimit}
                  onChange={(event) => setForm((current) => ({ ...current, perUserLimit: Number(event.target.value) }))}
                />
              </label>
            </div>
            {typeFilter === "FLASH_SALE" ? (
              <label>
                <span className="admin-detail-label">Stock limit</span>
                <input
                  type="number"
                  value={form.stockLimit}
                  onChange={(event) => setForm((current) => ({ ...current, stockLimit: Number(event.target.value) }))}
                />
              </label>
            ) : null}
            <button type="submit" disabled={saving || !canSubmit}>
              {saving ? "Dang luu..." : selected ? "Cap nhat" : "Tao moi"}
            </button>
          </form>
        </div>

        <div className="admin-card admin-detail-panel">
          <div className="admin-detail-head">
            <div>
              <h3 style={{ margin: 0 }}>Danh sach</h3>
              <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>{visibleLabel}</p>
            </div>
            <button type="button" onClick={() => void load()}>
              Reload
            </button>
          </div>

          {loading ? (
            <div className="admin-empty">Dang tai discount...</div>
          ) : filteredPromotions.length === 0 ? (
            <div className="admin-empty">Khong co discount nao.</div>
          ) : (
            <>
              <div className="admin-table-shell">
                <table className="admin-table admin-table-compact">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Type</th>
                      <th>Status</th>
                      <th>Time</th>
                      <th className="admin-table-actions">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageItems.map((promotion) => (
                    <tr key={promotion.promotionId}>
                      <td>
                        <div className="admin-table-user">
                          <div className="admin-user-avatar">D</div>
                          <div>
                            <strong>{promotion.name}</strong>
                            <span>{promotion.promotionId}</span>
                          </div>
                        </div>
                      </td>
                      <td>{promotion.type}</td>
                      <td>
                        <span className={`admin-status ${promotion.status === "ACTIVE" ? "active" : promotion.status === "SCHEDULED" ? "pending" : promotion.status === "DISABLED" ? "inactive" : "investigating"}`}>
                          {promotion.status}
                        </span>
                      </td>
                      <td>
                        <span className="admin-detail-label">{promotion.startTime.slice(0, 10)} - {promotion.endTime.slice(0, 10)}</span>
                      </td>
                      <td className="admin-table-actions">
                        <button type="button" onClick={() => edit(promotion)}>
                          Sua
                        </button>
                        <button type="button" onClick={() => void activate(promotion)}>
                          Active
                        </button>
                        <button type="button" onClick={() => void deactivate(promotion)}>
                          Off
                        </button>
                        <button type="button" onClick={() => void remove(promotion)}>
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
                  Trang {currentPage} / {totalPages} - {filteredPromotions.length} muc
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
