import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { reviewApi, type ReviewResponse } from "../../features/reviews/api";
import { includesQuery, paginate } from "../../utils/table";

const PAGE_SIZE = 8;

export function ReviewsPage() {
  const { t } = useTranslation();
  const [reviews, setReviews] = useState<ReviewResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      setReviews(await reviewApi.getReviews());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t("reviews.loadError"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filteredReviews = useMemo(
    () =>
      reviews.filter((review) =>
        includesQuery(query, review.id, review.comment, review.commenterName, review.userId, review.productId, review.shopId, review.rating),
      ),
    [query, reviews],
  );

  const { currentPage, totalPages, pageItems } = useMemo(
    () => paginate(filteredReviews, page, PAGE_SIZE),
    [filteredReviews, page],
  );

  useEffect(() => {
    setPage(1);
  }, [query]);

  useEffect(() => {
    setPage(currentPage);
  }, [currentPage, totalPages]);

  const toggleHidden = async (reviewId: string, hidden: boolean) => {
    try {
      setError(null);
      await reviewApi.hideReview(reviewId, hidden);
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : t("reviews.updateError"));
    }
  };

  const remove = async (reviewId: string) => {
    try {
      setError(null);
      await reviewApi.deleteReview(reviewId);
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : t("reviews.deleteError"));
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">{t("reviews.kicker")}</p>
          <h1>{t("reviews.title")}</h1>
        </div>
      </div>

      <div className="admin-toolbar">
        <input
          className="admin-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("reviews.searchPlaceholder")}
        />
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {loading ? (
        <div className="admin-empty">{t("reviews.loading")}</div>
      ) : filteredReviews.length === 0 ? (
        <div className="admin-empty">{t("reviews.empty")}</div>
      ) : (
        <>
          <div className="admin-table-shell">
            <table className="admin-table admin-table-compact">
              <thead>
                <tr>
                  <th>{t("reviews.review")}</th>
                  <th>{t("common.user")}</th>
                  <th>{t("reviews.product")}</th>
                  <th>{t("reviews.rating")}</th>
                  <th>{t("reviews.hidden")}</th>
                  <th className="admin-table-actions">{t("common.action")}</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((review) => (
                  <tr key={review.id}>
                    <td>{review.comment || "--"}</td>
                    <td>
                      <div className="admin-table-user">
                        <div className="admin-user-avatar">{(review.commenterName || review.userId).slice(0, 1).toUpperCase()}</div>
                        <div>
                          <strong>{review.commenterName || review.userId}</strong>
                          <span>{review.userId}</span>
                        </div>
                      </div>
                    </td>
                    <td>{review.productId}</td>
                    <td>{review.rating}</td>
                    <td>{review.hidden ? t("common.yes") : t("common.no")}</td>
                    <td className="admin-table-actions">
                      <button type="button" onClick={() => void toggleHidden(review.id, !review.hidden)}>
                        {review.hidden ? t("reviews.show") : t("reviews.hide")}
                      </button>
                      <button type="button" onClick={() => void remove(review.id)}>
                        {t("reviews.delete")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="admin-pagination">
            <span>{t("reviews.pageSummary", { page: currentPage, totalPages, count: filteredReviews.length })}</span>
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
  );
}
