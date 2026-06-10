import { useEffect, useMemo, useState } from "react";
import { reviewApi } from "../api";
import type { ReviewResponse } from "../types";
import { ReviewStars } from "./ReviewStars";
import "./review.css";

interface ProductReviewsSectionProps {
  productId: string;
}

const formatDate = (value: string) =>
  new Date(value).toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

export const ProductReviewsSection = ({ productId }: ProductReviewsSectionProps) => {
  const [reviews, setReviews] = useState<ReviewResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadReviews = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await reviewApi.getProductReviews(productId);
        setReviews(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Không tải được đánh giá.");
      } finally {
        setLoading(false);
      }
    };

    void loadReviews();
  }, [productId]);

  const summary = useMemo(() => {
    if (reviews.length === 0) {
      return { average: 0, count: 0 };
    }

    const average = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
    return {
      average,
      count: reviews.length,
    };
  }, [reviews]);

  return (
    <section className="review-section">
      <div className="review-section-header">
        <div>
          <h3>Đánh giá từ người mua</h3>
          <p>Chỉ đơn hoàn thành mới tạo được đánh giá, dữ liệu được hiển thị theo từng sản phẩm.</p>
        </div>
        <div className="review-summary-card">
          <strong>{summary.average ? summary.average.toFixed(1) : "0.0"}/5</strong>
          <span>{summary.count} đánh giá</span>
        </div>
      </div>

      {error ? <div className="review-message error">{error}</div> : null}

      {loading ? (
        <div className="review-disabled">Đang tải đánh giá...</div>
      ) : reviews.length === 0 ? (
        <div className="review-empty">Sản phẩm này chưa có đánh giá.</div>
      ) : (
        <div className="review-list">
          {reviews.map((review) => (
            <article key={review.id} className="review-card">
              <div className="review-card-top">
                <div>
                  <strong>{review.commenterName || "Người mua"}</strong>
                  <p>{formatDate(review.createdAt)}</p>
                </div>
                <ReviewStars value={review.rating} disabled />
              </div>
              {review.comment ? <p className="review-comment">{review.comment}</p> : null}
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
