import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { categoryApi, type AdminCategoryRequest, type AdminCategoryResponse } from "../../features/categories/api";
import { includesQuery, paginate } from "../../utils/table";

type CategoryFormState = {
  categoryName: string;
  parentId: string;
  urlImage: string;
  tryOnType: string;
};

const DEFAULT_FORM: CategoryFormState = {
  categoryName: "",
  parentId: "",
  urlImage: "",
  tryOnType: "",
};

const PAGE_SIZE = 8;

function flattenCategories(nodes: AdminCategoryResponse[], depth = 0): Array<AdminCategoryResponse & { depth: number }> {
  return nodes.flatMap((node) => [{ ...node, depth }, ...flattenCategories(node.children ?? [], depth + 1)]);
}

function findCategoryById(nodes: AdminCategoryResponse[], categoryId: string | undefined): AdminCategoryResponse | null {
  if (!categoryId) {
    return null;
  }

  for (const node of nodes) {
    if (node.categoryId === categoryId) {
      return node;
    }
    const nested = findCategoryById(node.children ?? [], categoryId);
    if (nested) {
      return nested;
    }
  }

  return null;
}

function collectDescendantIds(node?: AdminCategoryResponse | null): Set<string> {
  const ids = new Set<string>();
  if (!node) {
    return ids;
  }

  const walk = (current: AdminCategoryResponse) => {
    current.children?.forEach((child) => {
      ids.add(child.categoryId);
      walk(child);
    });
  };

  walk(node);
  return ids;
}

export function CategoriesPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<AdminCategoryResponse[]>([]);
  const [selected, setSelected] = useState<AdminCategoryResponse | null>(null);
  const [form, setForm] = useState<CategoryFormState>(DEFAULT_FORM);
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
      const data = await categoryApi.list();
      setCategories(data);
      if (selected) {
        setSelected(findCategoryById(data, selected.categoryId));
      }
    } catch (loadError) {
      setCategories([]);
      setError(loadError instanceof Error ? loadError.message : "Khong the tai danh sach category.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const flatCategories = useMemo(() => flattenCategories(categories), [categories]);
  const selectedNode = useMemo(() => findCategoryById(categories, selected?.categoryId ?? undefined), [categories, selected]);
  const blockedParentIds = useMemo(() => collectDescendantIds(selectedNode), [selectedNode]);

  const filteredCategories = useMemo(
    () =>
      flatCategories.filter((category) =>
        includesQuery(
          query,
          category.categoryId,
          category.categoryName,
          category.categoryPath,
          category.parentId,
          category.level ?? "",
        ),
      ),
    [flatCategories, query],
  );

  const { currentPage, totalPages, pageItems } = useMemo(
    () => paginate(filteredCategories, page, PAGE_SIZE),
    [filteredCategories, page],
  );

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

  const edit = (category: AdminCategoryResponse) => {
    setSelected(category);
    setForm({
      categoryName: category.categoryName,
      parentId: category.parentId || "",
      urlImage: category.urlImage || "",
      tryOnType: category.tryOnType || "",
    });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form.categoryName.trim().length === 0) {
      setError("Vui long nhap ten category.");
      return;
    }
    if (selected && selected.categoryId === form.parentId) {
      setError("Category khong the chon chinh no lam parent.");
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setMessage(null);

      const payload: AdminCategoryRequest = {
        categoryName: form.categoryName,
        parentId: form.parentId || null,
        urlImage: form.urlImage || null,
        tryOnType: form.tryOnType || null,
      };

      if (selected) {
        await categoryApi.update(selected.categoryId, payload);
        setMessage("Da cap nhat category.");
      } else {
        await categoryApi.create(payload);
        setMessage("Da tao category.");
      }

      await load();
      startNew();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Khong the luu category.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (category: AdminCategoryResponse) => {
    if (!window.confirm("Xoa category nay?")) {
      return;
    }
    try {
      setSaving(true);
      setError(null);
      setMessage(null);
      await categoryApi.delete(category.categoryId);
      if (selected?.categoryId === category.categoryId) {
        startNew();
      }
      setMessage("Da xoa category.");
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Khong the xoa category.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">Content management</p>
          <h1>Categories</h1>
          <p>Quan ly cay danh muc san pham, gom tao, sua, xoa, anh va parent.</p>
        </div>
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {message ? <div className="admin-notice success">{message}</div> : null}

      <div className="admin-detail-grid">
        <div className="admin-card admin-detail-panel">
          <div className="admin-detail-head">
            <div>
              <h3 style={{ margin: 0 }}>{selected ? "Cap nhat category" : "Tao category moi"}</h3>
              <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>
                Parent va anh la tuy chon, dung de day du thong tin ngay trong form.
              </p>
            </div>
            <button type="button" onClick={startNew}>
              Lam moi
            </button>
          </div>

          <form className="admin-detail-stack" onSubmit={submit}>
            <label>
              <span className="admin-detail-label">Ten category</span>
              <input
                value={form.categoryName}
                onChange={(event) => setForm((current) => ({ ...current, categoryName: event.target.value }))}
              />
            </label>
            <label>
              <span className="admin-detail-label">Parent</span>
              <select value={form.parentId} onChange={(event) => setForm((current) => ({ ...current, parentId: event.target.value }))}>
                <option value="">Khong co</option>
                {flatCategories
                  .filter((item) => !selected || (item.categoryId !== selected.categoryId && !blockedParentIds.has(item.categoryId)))
                  .map((item) => (
                    <option key={item.categoryId} value={item.categoryId}>
                      {`${"—".repeat(item.depth)} ${item.categoryPath || item.categoryName}`}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              <span className="admin-detail-label">Image URL</span>
              <input
                value={form.urlImage}
                onChange={(event) => setForm((current) => ({ ...current, urlImage: event.target.value }))}
                placeholder="https://..."
              />
            </label>
            <label>
              <span className="admin-detail-label">Try-on type</span>
              <select
                value={form.tryOnType}
                onChange={(event) => setForm((current) => ({ ...current, tryOnType: event.target.value }))}
              >
                <option value="">Khong ho tro</option>
                <option value="upper_body">upper_body</option>
                <option value="lower_body">lower_body</option>
              </select>
            </label>
            <div className="admin-image-preview">
              {form.urlImage ? (
                <img src={form.urlImage} alt={form.categoryName || "Category preview"} />
              ) : (
                <div className="admin-empty">Chua co anh preview.</div>
              )}
            </div>
            <button type="submit" disabled={saving}>
              {saving ? "Dang luu..." : selected ? "Cap nhat" : "Tao moi"}
            </button>
          </form>
        </div>

        <div className="admin-card admin-detail-panel">
          <div className="admin-detail-head">
            <div>
              <h3 style={{ margin: 0 }}>Danh sach category</h3>
              <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>Co search va phan trang de tra cuu nhanh hon.</p>
            </div>
            <button type="button" onClick={() => void load()}>
              Tai lai
            </button>
          </div>

          <div className="admin-toolbar">
            <input
              className="admin-search-input"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tim theo ten, path, parent hoac id"
            />
          </div>

          {loading ? (
            <div className="admin-empty">Dang tai category...</div>
          ) : filteredCategories.length === 0 ? (
            <div className="admin-empty">Khong tim thay category phu hop.</div>
          ) : (
            <>
              <div className="admin-table-shell">
                <table className="admin-table admin-table-compact">
                  <thead>
                    <tr>
                      <th>Anh</th>
                      <th>Ten</th>
                      <th>Try-on</th>
                      <th>Parent</th>
                      <th>Level</th>
                      <th>Path</th>
                      <th className="admin-table-actions">Thao tac</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageItems.map((category) => (
                      <tr key={category.categoryId}>
                        <td>
                          <div className="admin-media-cell">
                            <div className="admin-media-thumb">
                              {category.urlImage ? (
                                <img src={category.urlImage} alt={category.categoryName} />
                              ) : (
                                <span>{category.categoryName.slice(0, 1).toUpperCase()}</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="admin-table-user">
                            <div>
                              <strong>{`${"—".repeat(category.depth)} ${category.categoryName}`}</strong>
                              <span>{category.categoryId}</span>
                            </div>
                          </div>
                        </td>
                        <td>{category.tryOnType || "-"}</td>
                        <td>{category.parentId || "-"}</td>
                        <td>{category.level ?? 0}</td>
                        <td>{category.categoryPath || category.categoryName}</td>
                        <td className="admin-table-actions">
                          <button type="button" onClick={() => navigate(`/categories/${category.categoryId}`)}>
                            Chi tiet
                          </button>
                          <button type="button" onClick={() => edit(category)}>
                            Sua
                          </button>
                          <button type="button" onClick={() => void remove(category)}>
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
                  Trang {currentPage} / {totalPages} - {filteredCategories.length} muc
                </span>
                <div className="admin-pagination-actions">
                  <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={currentPage <= 1}>
                    Trang truoc
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                    disabled={currentPage >= totalPages}
                  >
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
