import { useEffect, useMemo, useState } from "react";
import { reviewApi, type ReviewResponse } from "../../features/reviews/api";
import { includesQuery, paginate } from "../../utils/table";

const PAGE_SIZE = 8;

export function ReviewsPage() {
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
      setError(loadError instanceof Error ? loadError.message : "Khong the tai danh sach review.");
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
      setError(actionError instanceof Error ? actionError.message : "Không thể cập nhật review.");
    }
  };

  const remove = async (reviewId: string) => {
    try {
      setError(null);
      await reviewApi.deleteReview(reviewId);
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Không thể xóa review.");
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">Review moderation</p>
          <h1>Reviews</h1>
        </div>
      </div>

      <div className="admin-toolbar">
        <input
          className="admin-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Tim theo review, user, product hoac shop"
        />
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {loading ? (
        <div className="admin-empty">Dang tai review...</div>
      ) : filteredReviews.length === 0 ? (
        <div className="admin-empty">Khong co review.</div>
      ) : (
        <>
          <div className="admin-table-shell">
            <table className="admin-table admin-table-compact">
              <thead>
                <tr>
                  <th>Review</th>
                  <th>User</th>
                  <th>Product</th>
                  <th>Rating</th>
                  <th>Hidden</th>
                  <th className="admin-table-actions">Action</th>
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
                    <td>{review.hidden ? "Yes" : "No"}</td>
                    <td className="admin-table-actions">
                      <button type="button" onClick={() => void toggleHidden(review.id, !review.hidden)}>
                        {review.hidden ? "Hien" : "An"}
                      </button>
                      <button type="button" onClick={() => void remove(review.id)}>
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
              Trang {currentPage} / {totalPages} - {filteredReviews.length} muc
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
  );
}
