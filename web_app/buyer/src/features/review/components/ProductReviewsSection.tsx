import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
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
        setError(err instanceof Error ? err.message : t("review.loadError"));
      } finally {
        setLoading(false);
      }
    };

    void loadReviews();
  }, [productId, t]);

  const summary = useMemo(() => {
    if (reviews.length === 0) return { average: 0, count: 0 };
    const average = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
    return { average, count: reviews.length };
  }, [reviews]);

  return (
    <section className="review-section">
      <div className="review-section-header">
        <div>
          <h3>{t("review.buyerReviews")}</h3>
          <p>{t("review.productReviewHint")}</p>
        </div>
        <div className="review-summary-card">
          <strong>{summary.average ? summary.average.toFixed(1) : "0.0"}/5</strong>
          <span>{t("review.count", { count: summary.count })}</span>
        </div>
      </div>

      {error ? <div className="review-message error">{error}</div> : null}

      {loading ? (
        <div className="review-disabled">{t("review.loading")}</div>
      ) : reviews.length === 0 ? (
        <div className="review-empty">{t("review.empty")}</div>
      ) : (
        <div className="review-list">
          {reviews.map((review) => (
            <article key={review.id} className="review-card">
              <div className="review-card-top">
                <div>
                  <strong>{review.commenterName || t("review.buyerFallback")}</strong>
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
