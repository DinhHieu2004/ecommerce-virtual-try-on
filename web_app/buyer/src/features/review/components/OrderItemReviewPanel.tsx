import { useEffect, useState } from "react";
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
        setMessage(error instanceof Error ? error.message : "Không tải được đánh giá hiện tại.");
      } finally {
        setLoading(false);
      }
    };

    void loadReview();
  }, [isCompleted, orderItemId]);

  const handleSubmit = async () => {
    if (!rating) {
      setMessage("Vui lòng chọn số sao.");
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
      setMessage("Đánh giá đã được lưu.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không thể lưu đánh giá.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="review-panel">
      <div className="review-panel-header">
        <div>
          <h4>Đánh giá sản phẩm</h4>
          <p>Chỉ đơn hàng hoàn thành mới được phép gửi đánh giá cho từng item.</p>
        </div>
        <span className={`review-panel-badge ${isCompleted ? "success" : "muted"}`}>
          {existingReview ? "Đã đánh giá" : isCompleted ? "Completed" : getOrderStatusLabel(orderStatus)}
        </span>
      </div>

      <div className="review-item-summary">
        {productImage ? <img src={productImage} alt={productName} /> : null}
        <div>
          <strong>{productName}</strong>
          <p>Mã item: {orderItemId}</p>
        </div>
      </div>

      {!isCompleted ? (
        <div className="review-disabled">
          Mục này chỉ mở đánh giá sau khi đơn hàng chuyển sang COMPLETED.
        </div>
      ) : loading ? (
        <div className="review-disabled">Đang tải đánh giá...</div>
      ) : (
        <>
          {existingReview ? <div className="review-message">Bạn đã đánh giá item này.</div> : null}
          <ReviewStars value={rating} onChange={setRating} disabled={saving} />
          <textarea
            className="review-textarea"
            placeholder="Chia sẻ trải nghiệm của bạn về sản phẩm này"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            rows={4}
            disabled={saving}
          />
          <div className="review-actions">
            <button className="review-submit-btn" onClick={handleSubmit} disabled={saving}>
              {existingReview ? "Cập nhật đánh giá" : "Gửi đánh giá"}
            </button>
          </div>
          {message ? <div className="review-message">{message}</div> : null}
        </>
      )}
    </section>
  );
};
