import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { reviewApi } from "../api";
import { getOrderStatusLabel } from "../../order/status";
import type { ReviewResponse } from "../types";
import { ReviewStars } from "./ReviewStars";
import "./review.css";

interface OrderItemReviewPanelProps {
  orderItemId: string;
  orderStatus: string;
  productId: string;
  productName: string;
  productImage?: string;
  shopId: string;
}

export const OrderItemReviewPanel = ({
  orderItemId,
  orderStatus,
  productId,
  productName,
  productImage,
  shopId,
}: OrderItemReviewPanelProps) => {
  const { t } = useTranslation();
  const isCompleted = orderStatus === "COMPLETED";
  const [existingReview, setExistingReview] = useState<ReviewResponse | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const loadReview = async () => {
      if (!isCompleted) {
        return;
      }

      try {
        setLoading(true);
        const review = await reviewApi.getMyReviewByOrderItem(orderItemId);
        if (review) {
          setExistingReview(review);
          setRating(review.rating);
          setComment(review.comment || "");
        }
      } catch (error) {
        setMessage(error instanceof Error ? error.message : t("review.loadError"));
      } finally {
        setLoading(false);
      }
    };

    void loadReview();
  }, [isCompleted, orderItemId, t]);

  const handleSubmit = async () => {
    if (!rating) {
      setMessage(t("review.ratingRequired"));
      return;
    }

    try {
      setSaving(true);
      setMessage(null);

      const payload = {
        orderItemId,
        productId,
        shopId,
        rating,
        comment: comment.trim() || null,
      };

      const review = existingReview
        ? await reviewApi.updateReview(existingReview.id, {
            shopId,
            rating,
            comment: comment.trim() || null,
          })
        : await reviewApi.createReview(payload);

      setExistingReview(review);
      setRating(review.rating);
      setComment(review.comment || "");
      setMessage(t("review.saved"));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t("review.saveError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="review-panel">
      <div className="review-panel-header">
        <div>
          <h4>{t("review.productReview")}</h4>
          <p>{t("review.orderCompleteOnly")}</p>
        </div>
        <span className={`review-panel-badge ${isCompleted ? "success" : "muted"}`}>
          {existingReview ? t("review.reviewed") : isCompleted ? t("orderStatus.COMPLETED") : getOrderStatusLabel(orderStatus, t)}
        </span>
      </div>

      <div className="review-item-summary">
        {productImage ? <img src={productImage} alt={productName} /> : null}
        <div>
          <strong>{productName}</strong>
          <p>{t("review.itemId", { id: orderItemId })}</p>
        </div>
      </div>

      {!isCompleted ? (
        <div className="review-disabled">
          {t("review.disabledUntilComplete")}
        </div>
      ) : loading ? (
        <div className="review-disabled">{t("review.loading")}</div>
      ) : (
        <>
          {existingReview ? <div className="review-message">{t("review.alreadyReviewed")}</div> : null}
          <ReviewStars value={rating} onChange={setRating} disabled={saving} />
          <textarea
            className="review-textarea"
            placeholder={t("review.commentPlaceholder")}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            rows={4}
            disabled={saving}
          />
          <div className="review-actions">
            <button className="review-submit-btn" onClick={handleSubmit} disabled={saving}>
              {existingReview ? t("review.update") : t("review.submit")}
            </button>
          </div>
          {message ? <div className="review-message">{message}</div> : null}
        </>
      )}
    </section>
  );
};
