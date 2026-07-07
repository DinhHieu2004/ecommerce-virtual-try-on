import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { categoryApi, type AdminCategoryResponse } from "../../features/categories/api";

function flattenCategories(nodes: AdminCategoryResponse[], depth = 0): Array<AdminCategoryResponse & { depth: number }> {
  return nodes.flatMap((node) => [{ ...node, depth }, ...flattenCategories(node.children ?? [], depth + 1)]);
}

const treePrefix = (depth: number) => (depth > 0 ? `${"-".repeat(depth)} ` : "");

export function CategoryDetailPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [category, setCategory] = useState<AdminCategoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!id) {
        setError(t("categories.missingId"));
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        setCategory(await categoryApi.detail(id));
      } catch (loadError) {
        setCategory(null);
        setError(loadError instanceof Error ? loadError.message : t("categories.detailLoadError"));
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [id, t]);

  const childCategories = useMemo(() => flattenCategories(category?.children ?? []), [category]);

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">{t("categories.detailKicker")}</p>
          <h1>{t("categories.detailTitle")}</h1>
          <p>{t("categories.detailSubtitle")}</p>
        </div>
        <button className="admin-back-btn" onClick={() => navigate("/categories")}>
          {t("orders.back")}
        </button>
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}

      {loading ? (
        <div className="admin-empty">{t("categories.loadingDetail")}</div>
      ) : !category ? (
        <div className="admin-empty">{t("categories.notFound")}</div>
      ) : (
        <>
          <div className="admin-stats">
            <article className="admin-stat-card">
              <span>ID</span>
              <strong>{category.categoryId.slice(0, 8)}</strong>
            </article>
            <article className="admin-stat-card">
              <span>{t("categories.tryOnType")}</span>
              <strong>{category.tryOnType || "-"}</strong>
            </article>
            <article className="admin-stat-card">
              <span>{t("common.level")}</span>
              <strong>{category.level ?? 0}</strong>
            </article>
            <article className="admin-stat-card">
              <span>{t("categories.children")}</span>
              <strong>{category.children?.length ?? 0}</strong>
            </article>
            <article className="admin-stat-card">
              <span>{t("categories.parent")}</span>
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
                  <div className="admin-empty">{t("categories.noImage")}</div>
                )}
              </div>

              <div className="admin-detail-meta">
                <div className="admin-detail-stack">
                  <span className="admin-detail-label">{t("categories.categoryId")}</span>
                  <p>{category.categoryId}</p>
                </div>
                <div className="admin-detail-stack">
                  <span className="admin-detail-label">{t("categories.parentId")}</span>
                  <p>{category.parentId || "-"}</p>
                </div>
                <div className="admin-detail-stack">
                  <span className="admin-detail-label">{t("common.level")}</span>
                  <p>{category.level ?? 0}</p>
                </div>
                <div className="admin-detail-stack">
                  <span className="admin-detail-label">{t("categories.tryOnType")}</span>
                  <p>{category.tryOnType || "-"}</p>
                </div>
                <div className="admin-detail-stack">
                  <span className="admin-detail-label">{t("categories.imageUrl")}</span>
                  <p>{category.urlImage || "-"}</p>
                </div>
              </div>
            </section>

            <section className="admin-card admin-detail-panel">
              <div className="admin-detail-head">
                <div>
                  <h3 style={{ margin: 0 }}>{t("categories.childList")}</h3>
                  <p style={{ margin: "6px 0 0", color: "var(--text-muted)" }}>{t("categories.childListSubtitle")}</p>
                </div>
              </div>

              {childCategories.length === 0 ? (
                <div className="admin-empty">{t("categories.noChildren")}</div>
              ) : (
                <div className="admin-table-shell">
                  <table className="admin-table admin-table-compact">
                    <thead>
                      <tr>
                        <th>{t("categories.image")}</th>
                        <th>{t("commerce.name")}</th>
                        <th>{t("categories.tryOnType")}</th>
                        <th>{t("common.level")}</th>
                        <th>{t("categories.path")}</th>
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
                          <td>{`${treePrefix(child.depth)}${child.categoryName}`}</td>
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
