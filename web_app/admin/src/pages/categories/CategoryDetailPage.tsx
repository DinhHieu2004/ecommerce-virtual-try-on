import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { categoryApi, type AdminCategoryResponse } from "../../features/categories/api";

function flattenCategories(nodes: AdminCategoryResponse[], depth = 0): Array<AdminCategoryResponse & { depth: number }> {
  return nodes.flatMap((node) => [{ ...node, depth }, ...flattenCategories(node.children ?? [], depth + 1)]);
}

export function CategoryDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [category, setCategory] = useState<AdminCategoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!id) {
        setError("Thieu category id.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        setCategory(await categoryApi.detail(id));
      } catch (loadError) {
        setCategory(null);
        setError(loadError instanceof Error ? loadError.message : "Khong the tai chi tiet category.");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [id]);

  const childCategories = useMemo(() => flattenCategories(category?.children ?? []), [category]);

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">Category detail</p>
          <h1>Chi tiet category</h1>
          <p>Xem anh, parent va cay con cua category hien tai.</p>
        </div>
        <button className="admin-back-btn" onClick={() => navigate("/categories")}>
          Quay lai
        </button>
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}

      {loading ? (
        <div className="admin-empty">Dang tai chi tiet category...</div>
      ) : !category ? (
        <div className="admin-empty">Khong tim thay category.</div>
      ) : (
        <>
          <div className="admin-stats">
            <article className="admin-stat-card">
              <span>ID</span>
              <strong>{category.categoryId.slice(0, 8)}</strong>
            </article>
            <article className="admin-stat-card">
              <span>Try-on</span>
              <strong>{category.tryOnType || "-"}</strong>
            </article>
            <article className="admin-stat-card">
              <span>Level</span>
              <strong>{category.level ?? 0}</strong>
            </article>
            <article className="admin-stat-card">
              <span>Children</span>
              <strong>{category.children?.length ?? 0}</strong>
            </article>
            <article className="admin-stat-card">
              <span>Parent</span>
              <strong>{category.parentId || "-"}</strong>
            </article>
          </div>

          <div className="admin-detail-grid">
            <section className="admin-card admin-detail-panel">
              <div className="admin-detail-head">
                <div>
                  <h3 style={{ margin: 0 }}>{category.categoryName}</h3>
                  <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>{category.categoryPath || category.categoryName}</p>
                </div>
              </div>

              <div className="admin-image-preview large">
                {category.urlImage ? (
                  <img src={category.urlImage} alt={category.categoryName} />
                ) : (
                  <div className="admin-empty">Khong co anh category.</div>
                )}
              </div>

              <div className="admin-detail-meta">
                <div className="admin-detail-stack">
                  <span className="admin-detail-label">Category ID</span>
                  <p>{category.categoryId}</p>
                </div>
                <div className="admin-detail-stack">
                  <span className="admin-detail-label">Parent ID</span>
                  <p>{category.parentId || "-"}</p>
                </div>
                <div className="admin-detail-stack">
                  <span className="admin-detail-label">Level</span>
                  <p>{category.level ?? 0}</p>
                </div>
                <div className="admin-detail-stack">
                  <span className="admin-detail-label">Try-on type</span>
                  <p>{category.tryOnType || "-"}</p>
                </div>
                <div className="admin-detail-stack">
                  <span className="admin-detail-label">Image URL</span>
                  <p>{category.urlImage || "-"}</p>
                </div>
              </div>
            </section>

            <section className="admin-card admin-detail-panel">
              <div className="admin-detail-head">
                <div>
                  <h3 style={{ margin: 0 }}>Danh sach con</h3>
                  <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>Hien thi toan bo child category trong cay.</p>
                </div>
              </div>

              {childCategories.length === 0 ? (
                <div className="admin-empty">Category nay chua co child.</div>
              ) : (
                <div className="admin-table-shell">
                  <table className="admin-table admin-table-compact">
                    <thead>
                      <tr>
                        <th>Anh</th>
                        <th>Ten</th>
                        <th>Try-on</th>
                        <th>Level</th>
                        <th>Path</th>
                      </tr>
                    </thead>
                    <tbody>
                      {childCategories.map((child) => (
                        <tr key={child.categoryId}>
                          <td>
                            <div className="admin-media-cell">
                              <div className="admin-media-thumb">
                                {child.urlImage ? (
                                  <img src={child.urlImage} alt={child.categoryName} />
                                ) : (
                                  <span>{child.categoryName.slice(0, 1).toUpperCase()}</span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td>{`${"—".repeat(child.depth)} ${child.categoryName}`}</td>
                          <td>{child.tryOnType || "-"}</td>
                          <td>{child.level ?? 0}</td>
                          <td>{child.categoryPath || child.categoryName}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
