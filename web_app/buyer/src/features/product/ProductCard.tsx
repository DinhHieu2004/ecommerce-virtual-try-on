import { Card } from "../../shared/ui/Card";
import "./ProductCard.css";

export interface ProductCardProps {
  title: string;
  imageUrl?: string | null;
  price?: number | null;
  originalPrice?: number | null;
  ratingAverage?: number | null;
  ratingCount?: number | null;
  promotionType?: string | null;
  onPromotion?: boolean | null;
  onClick?: () => void;
}

const formatPrice = (price?: number | null) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(price ?? 0);

const formatRating = (value?: number | null) => (value && value > 0 ? value.toFixed(1) : "0.0");

const getPromotionLabel = (promotionType?: string | null) =>
  promotionType === "FLASH_SALE" ? "Flash Sale" : "Sale";

export const ProductCard = ({
  title,
  imageUrl,
  price,
  originalPrice,
  ratingAverage,
  ratingCount,
  promotionType,
  onPromotion,
  onClick,
}: ProductCardProps) => {
  const hasDiscount = Boolean(onPromotion && originalPrice && price && originalPrice > price);

  return (
    <Card className="product-card" onClick={onClick}>
      <div className="product-card__image-wrap">
        {imageUrl ? (
          <img className="product-card__image" src={imageUrl} alt={title} />
        ) : (
          <div className="product-card__image product-card__image--empty">Không có ảnh</div>
        )}
      </div>
      <div className="product-card__body">
        <div className="product-card__title">{title}</div>

        <div className="product-card__price-row">
          <span className={`product-card__price ${onPromotion ? "product-card__price--promotion" : ""}`}>
            {price ? formatPrice(price) : "Liên hệ"}
          </span>
          {hasDiscount ? <span className="product-card__original-price">{formatPrice(originalPrice)}</span> : null}
        </div>

        <div className="product-card__rating-row">
          <span className="product-card__rating">{formatRating(ratingAverage)}/5</span>
          <span className="product-card__rating-separator">•</span>
          <span className="product-card__rating-count">{ratingCount || 0} đánh giá</span>
        </div>

        {onPromotion ? (
          <div className="product-card__badge">{getPromotionLabel(promotionType)}</div>
        ) : null}
      </div>
    </Card>
  );
};
