import { Star, Zap } from "lucide-react";
import { Card } from "../../shared/ui/Card";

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
  const discountPercentage = hasDiscount 
    ? Math.round(((originalPrice! - price!) / originalPrice!) * 100) 
    : 0;

  return (
    <Card hoverable className="group flex flex-col h-full overflow-hidden" onClick={onClick}>
      {/* Image Container */}
      <div className="relative aspect-square overflow-hidden bg-[var(--surface-2)] border-b border-[var(--border)]">
        {imageUrl ? (
          <img 
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 select-none" 
            src={imageUrl} 
            alt={title} 
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[var(--text-soft)] text-xs">
            No Image
          </div>
        )}
        
        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {onPromotion && (
            <div className="flex items-center gap-0.5 bg-red-500 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded-xs shadow-sm">
              <Zap size={9} fill="currentColor" />
              {promotionType === "FLASH_SALE" ? "FLASH SALE" : "SALE"}
            </div>
          )}
          {hasDiscount && (
            <div className="bg-orange-500 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded-xs shadow-sm">
              -{discountPercentage}%
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-3.5 flex flex-col flex-1 gap-1.5">
        <h3 className="text-xs font-medium text-[var(--text)] line-clamp-2 leading-snug min-h-[2.25rem] group-hover:text-[var(--accent)] transition-colors">
          {title}
        </h3>

        <div className="mt-auto">
          {/* Rating */}
          <div className="flex items-center gap-1 mb-1.5">
            <div className="flex items-center text-amber-400">
              <Star size={10} fill="currentColor" />
            </div>
            <span className="text-[10px] font-bold text-[var(--text)]">{formatRating(ratingAverage)}</span>
            <span className="text-[9px] text-[var(--text-soft)]">({ratingCount || 0})</span>
          </div>

          {/* Pricing */}
          <div className="flex flex-col">
            <div className="flex items-baseline gap-1">
              <span className={`text-sm font-bold ${onPromotion ? "text-red-500" : "text-[var(--text)]"}`}>
                {price ? formatPrice(price) : "Contact"}
              </span>
            </div>
            {hasDiscount && (
              <span className="text-[10px] text-[var(--text-soft)] line-through decoration-red-400/20 leading-none">
                {formatPrice(originalPrice)}
              </span>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};
