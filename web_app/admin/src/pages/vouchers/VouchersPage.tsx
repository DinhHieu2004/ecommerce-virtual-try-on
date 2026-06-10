import { useEffect, useMemo, useState, type FormEvent } from "react";
import { voucherApi, type VoucherResponse, type VoucherUpsertRequest } from "../../features/promotions/api";
import { formatLocalDatetime, isValidLocalDatetimeRange, toApiInstant } from "../../utils/datetime";
import { includesQuery, paginate } from "../../utils/table";

type VoucherStatusFilter = "ALL" | VoucherResponse["status"];
const PAGE_SIZE = 8;

type VoucherFormState = {
  code: string;
  name: string;
  description: string;
  discountType: VoucherUpsertRequest["discountType"];
  discountValue: number;
  minOrderValue: number;
  maxDiscountAmount: number;
  usageLimit: number;
  perUserLimit: number;
  startTime: string;
  endTime: string;
};

const DEFAULT_FORM: VoucherFormState = {
  code: "",
  name: "",
  description: "",
  discountType: "PERCENTAGE",
  discountValue: 10,
  minOrderValue: 0,
  maxDiscountAmount: 0,
  usageLimit: 0,
  perUserLimit: 1,
  startTime: "",
  endTime: "",
};

const STATUS_LABELS: Record<VoucherResponse["status"], string> = {
  DRAFT: "Nháp",
  SCHEDULED: "Lên lịch",
  ACTIVE: "Đang áp dụng",
  DISABLED: "Tạm dừng",
  EXPIRED: "Hết hạn",
};

const statusTone = (status: VoucherResponse["status"]) => {
  if (status === "ACTIVE") return "active";
  if (status === "SCHEDULED") return "pending";
  if (status === "EXPIRED" || status === "DISABLED") return "inactive";
  return "investigating";
};

export function VouchersPage() {
  const [vouchers, setVouchers] = useState<VoucherResponse[]>([]);
  const [selected, setSelected] = useState<VoucherResponse | null>(null);
  const [form, setForm] = useState<VoucherFormState>(DEFAULT_FORM);
  const [statusFilter, setStatusFilter] = useState<VoucherStatusFilter>("ALL");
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
      const data = await voucherApi.list();
      setVouchers(statusFilter === "ALL" ? data : data.filter((item) => item.status === statusFilter));
      if (selected && !data.some((item) => item.voucherId === selected.voucherId)) {
        setSelected(null);
      }
    } catch (loadError) {
      setVouchers([]);
      setError(loadError instanceof Error ? loadError.message : "Khong the tai danh sach voucher.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const stats = useMemo(
    () => ({
      total: vouchers.length,
      active: vouchers.filter((item) => item.status === "ACTIVE").length,
      expiring: vouchers.filter((item) => item.status === "SCHEDULED").length,
    }),
    [vouchers],
  );

  const filteredVouchers = useMemo(
    () =>
      vouchers.filter((voucher) =>
        includesQuery(
          query,
          voucher.voucherId,
          voucher.code,
          voucher.name,
          voucher.description,
          voucher.status,
          voucher.discountType,
          voucher.discountValue,
        ),
      ),
    [query, vouchers],
  );

  const { currentPage, totalPages, pageItems } = useMemo(
    () => paginate(filteredVouchers, page, PAGE_SIZE),
    [filteredVouchers, page],
  );

  useEffect(() => {
    setPage(1);
  }, [statusFilter, query]);

  useEffect(() => {
    setPage(currentPage);
  }, [currentPage, totalPages]);

  const startNew = () => {
    setSelected(null);
    setForm(DEFAULT_FORM);
  };

  const edit = (voucher: VoucherResponse) => {
    setSelected(voucher);
    setForm({
      code: voucher.code,
      name: voucher.name,
      description: voucher.description || "",
      discountType: voucher.discountType,
      discountValue: voucher.discountValue,
      minOrderValue: voucher.minOrderValue || 0,
      maxDiscountAmount: voucher.maxDiscountAmount || 0,
      usageLimit: voucher.usageLimit || 0,
      perUserLimit: voucher.perUserLimit || 1,
      startTime: formatLocalDatetime(voucher.startTime),
      endTime: formatLocalDatetime(voucher.endTime),
    });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form.code.trim().length === 0 || form.name.trim().length === 0) {
      setError("Vui lòng nhập code và tên voucher.");
      return;
    }
    if (form.discountValue <= 0) {
      setError("Giá trị giảm phải lớn hơn 0.");
      return;
    }
    if (form.startTime.trim().length === 0 || form.endTime.trim().length === 0) {
      setError("Vui lòng chọn thời gian bắt đầu và kết thúc.");
      return;
    }
    if (!isValidLocalDatetimeRange(form.startTime, form.endTime)) {
      setError("Thời gian bắt đầu phải trước thời gian kết thúc.");
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setMessage(null);

      const payload: VoucherUpsertRequest = {
        code: form.code,
        name: form.name,
        description: form.description,
        discountType: form.discountType,
        discountValue: form.discountValue,
        minOrderValue: form.minOrderValue || undefined,
        maxDiscountAmount: form.maxDiscountAmount || undefined,
        usageLimit: form.usageLimit || undefined,
        perUserLimit: form.perUserLimit || undefined,
        startTime: toApiInstant(form.startTime),
        endTime: toApiInstant(form.endTime),
      };

      if (selected) {
        await voucherApi.update(selected.voucherId, payload);
        setMessage("Da cap nhat voucher.");
      } else {
        await voucherApi.create(payload);
        setMessage("Da tao voucher.");
      }

      await load();
      startNew();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Khong the luu voucher.");
    } finally {
      setSaving(false);
    }
  };

  const activate = async (voucher: VoucherResponse) => {
    try {
      setError(null);
      setMessage(null);
      await voucherApi.activate(voucher.voucherId);
      setMessage("Da kich hoat voucher.");
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Khong the kich hoat voucher.");
    }
  };

  const deactivate = async (voucher: VoucherResponse) => {
    try {
      setError(null);
      setMessage(null);
      await voucherApi.deactivate(voucher.voucherId);
      setMessage("Da tam dung voucher.");
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Khong the tam dung voucher.");
    }
  };

  const remove = async (voucher: VoucherResponse) => {
    if (!window.confirm("Xoa voucher nay?")) {
      return;
    }
    try {
      setError(null);
      setMessage(null);
      await voucherApi.delete(voucher.voucherId);
      setMessage("Da xoa voucher.");
      if (selected?.voucherId === voucher.voucherId) {
        startNew();
      }
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Khong the xoa voucher.");
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">Voucher management</p>
          <h1>Voucher</h1>
          <p>Quản lý voucher riêng, không trộn vào giảm giá toàn sàn.</p>
        </div>
      </div>

      <div className="admin-stats">
        <article className="admin-stat-card">
          <span>Tong</span>
          <strong>{stats.total}</strong>
        </article>
        <article className="admin-stat-card">
          <span>Active</span>
          <strong>{stats.active}</strong>
        </article>
        <article className="admin-stat-card">
          <span>Lên lịch</span>
          <strong>{stats.expiring}</strong>
        </article>
      </div>

      <div className="admin-toolbar">
        <div className="admin-chip-group">
          {(["ALL", "DRAFT", "SCHEDULED", "ACTIVE", "DISABLED", "EXPIRED"] as VoucherStatusFilter[]).map((item) => (
            <button
              key={item}
              className={`admin-chip ${statusFilter === item ? "active" : ""}`}
              onClick={() => setStatusFilter(item)}
              type="button"
            >
              {item === "ALL" ? "Tất cả" : STATUS_LABELS[item]}
            </button>
          ))}
        </div>

        <input
          className="admin-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Tim theo code, ten, mo ta hoac trang thai"
        />
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {message ? <div className="admin-notice success">{message}</div> : null}

      <div className="admin-detail-grid">
        <div className="admin-card admin-detail-panel">
          <div className="admin-detail-head">
            <div>
              <h3 style={{ margin: 0 }}>{selected ? "Cap nhat voucher" : "Tao voucher moi"}</h3>
              <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>Form ngắn gọn, thông tin vừa đủ.</p>
            </div>
            <button type="button" onClick={startNew}>
              Reset
            </button>
          </div>

          <form className="admin-detail-stack" onSubmit={submit}>
            <div className="admin-detail-meta">
              <label>
                <span className="admin-detail-label">Code</span>
                <input required value={form.code} onChange={(event) => setForm((current) => ({ ...current, code: event.target.value }))} />
              </label>
              <label>
                <span className="admin-detail-label">Name</span>
                <input required value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
              </label>
            </div>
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
                    setForm((current) => ({ ...current, discountType: event.target.value as VoucherFormState["discountType"] }))
                  }
                >
                  <option value="PERCENTAGE">PERCENTAGE</option>
                  <option value="FIXED_AMOUNT">FIXED_AMOUNT</option>
                </select>
              </label>
              <label>
                <span className="admin-detail-label">Discount value</span>
                <input
                  required
                  type="number"
                  value={form.discountValue}
                  onChange={(event) => setForm((current) => ({ ...current, discountValue: Number(event.target.value) }))}
                />
              </label>
            </div>
            <div className="admin-detail-meta">
              <label>
                <span className="admin-detail-label">Min order value</span>
                <input
                  type="number"
                  value={form.minOrderValue}
                  onChange={(event) => setForm((current) => ({ ...current, minOrderValue: Number(event.target.value) }))}
                />
              </label>
              <label>
                <span className="admin-detail-label">Max discount amount</span>
                <input
                  type="number"
                  value={form.maxDiscountAmount}
                  onChange={(event) => setForm((current) => ({ ...current, maxDiscountAmount: Number(event.target.value) }))}
                />
              </label>
            </div>
            <div className="admin-detail-meta">
              <label>
                <span className="admin-detail-label">Usage limit</span>
                <input
                  type="number"
                  value={form.usageLimit}
                  onChange={(event) => setForm((current) => ({ ...current, usageLimit: Number(event.target.value) }))}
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
            <div className="admin-detail-meta">
              <label>
                <span className="admin-detail-label">Start time</span>
                <input
                  required
                  type="datetime-local"
                  value={form.startTime}
                  onChange={(event) => setForm((current) => ({ ...current, startTime: event.target.value }))}
                />
              </label>
              <label>
                <span className="admin-detail-label">End time</span>
                <input
                  required
                  type="datetime-local"
                  value={form.endTime}
                  onChange={(event) => setForm((current) => ({ ...current, endTime: event.target.value }))}
                />
              </label>
            </div>
            <button type="submit" disabled={saving}>
              {saving ? "Dang luu..." : selected ? "Cap nhat" : "Tao moi"}
            </button>
          </form>
        </div>

        <div className="admin-card admin-detail-panel">
          <div className="admin-detail-head">
            <div>
              <h3 style={{ margin: 0 }}>Danh sach voucher</h3>
              <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>Table gọn, status chỉ là text.</p>
            </div>
            <button type="button" onClick={() => void load()}>
              Tải lại
            </button>
          </div>

          {loading ? (
            <div className="admin-empty">Đang tải voucher...</div>
          ) : filteredVouchers.length === 0 ? (
            <div className="admin-empty">Không có voucher nào.</div>
          ) : (
            <>
              <div className="admin-table-shell">
                <table className="admin-table admin-table-compact">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Name</th>
                      <th>Status</th>
                      <th>Usage</th>
                      <th className="admin-table-actions">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageItems.map((voucher) => (
                    <tr key={voucher.voucherId}>
                      <td>
                        <div className="admin-table-user">
                          <div className="admin-user-avatar">V</div>
                          <div>
                            <strong>{voucher.code}</strong>
                            <span>{voucher.voucherId}</span>
                          </div>
                        </div>
                      </td>
                      <td>{voucher.name}</td>
                      <td>
                        <span className={`admin-status ${statusTone(voucher.status)}`}>{STATUS_LABELS[voucher.status]}</span>
                      </td>
                      <td>
                        {voucher.usedCount || 0}
                        {voucher.usageLimit != null ? ` / ${voucher.usageLimit}` : ""}
                      </td>
                      <td className="admin-table-actions">
                        <button type="button" onClick={() => edit(voucher)}>
                          Sua
                        </button>
                        <button type="button" onClick={() => void activate(voucher)}>
                          Kich hoat
                        </button>
                        <button type="button" onClick={() => void deactivate(voucher)}>
                          Tam dung
                        </button>
                        <button type="button" onClick={() => void remove(voucher)}>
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
                  Trang {currentPage} / {totalPages} - {filteredVouchers.length} muc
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
