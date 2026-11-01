import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Star, ShoppingBag, Loader2 } from "lucide-react";
import { useCart } from "../cart/hooks/useCart";
import { fetchProductDetail } from "../flash-sale/api/productApi";
import {
  calculateSiteWideDisplayPrice,
  canApplySiteWideDiscount,
  formatSiteWideDiscountValue,
  useSiteWideDiscount,
} from "../discounts/SiteWideDiscountProvider";

export interface ProductCardProps {
  productId?: string;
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
  productId,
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
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { discount: siteWideDiscount } = useSiteWideDiscount();
  const [adding, setAdding] = useState(false);

  const hasDiscount = Boolean(onPromotion && originalPrice && price && originalPrice > price);
  const hasShopPromotion = Boolean(onPromotion);
  const discountPercentage = hasDiscount 
    ? Math.round(((originalPrice! - price!) / originalPrice!) * 100) 
    : 0;
  const hasSiteWideDiscount = canApplySiteWideDiscount(siteWideDiscount, hasShopPromotion);
  const siteWideDiscountValue = siteWideDiscount
    ? formatSiteWideDiscountValue(siteWideDiscount, i18n.language)
    : "";
  const siteWideDisplayPrice = calculateSiteWideDisplayPrice(
    siteWideDiscount,
    hasShopPromotion,
    price,
  );

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!productId) return;
    try {
      setAdding(true);
      const detail = await fetchProductDetail(productId);
      if (detail.variants && detail.variants.length > 0) {
        // Select first variant as default
        const firstVariant = detail.variants[0];
        await addToCart({
          productId: detail.productId,
          variantId: firstVariant.variantId,
          quantity: 1
        });
        alert(`Đã thêm "${title}" vào giỏ hàng!`);
      } else {
        alert("Sản phẩm không có biến thể để thêm nhanh.");
      }
    } catch (err) {
      console.error(err);
      alert("Không thể thêm nhanh vào giỏ hàng.");
    } finally {
      setAdding(false);
    }
  };

  const handleCardClick = () => {
    if (onClick) {
      onClick();
    } else if (productId) {
      navigate(`/product/${productId}`);
    }
  };

  return (
    <div 
      className="group relative flex flex-col bg-[var(--surface)] border border-[var(--border)] rounded-[6px] overflow-hidden cursor-pointer shadow-sm hover:shadow-md hover:border-[var(--border-strong)] transition-all duration-300"
      onClick={handleCardClick}
    >
      {/* Image Container with 3:4 Aspect Ratio */}
      <div className="relative aspect-[3/4] overflow-hidden bg-[var(--surface-2)]">
        {imageUrl ? (
          <img 
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 select-none" 
            src={imageUrl} 
            alt={title} 
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[var(--text-soft)] text-xs font-medium">
            No Image
          </div>
        )}
        
        {/* Badges - Cozy & Intentional */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 z-10">
          {onPromotion && (
            <div className="bg-[var(--accent)] text-white text-[9px] font-semibold tracking-wider px-2 py-0.5 rounded-[2px] uppercase shadow-sm">
              {promotionType === "FLASH_SALE" ? "Flash Sale" : "Sale"}
            </div>
          )}
          {hasDiscount && (
            <div className="bg-[var(--accent-rose)] text-[var(--text)] text-[9px] font-bold px-2 py-0.5 rounded-[2px] shadow-sm">
              -{discountPercentage}%
            </div>
          )}
          {hasSiteWideDiscount && (
            <div className="bg-[var(--primary)] text-white text-[9px] font-bold px-2 py-0.5 rounded-[2px] shadow-sm">
              {t("siteWideDiscount.badge", { value: siteWideDiscountValue })}
            </div>
          )}
        </div>

        {/* Quick Add Overlay on Hover */}
        <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-[var(--primary)]/90 via-[var(--primary)]/40 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out flex justify-center items-center z-15">
          <button 
            onClick={handleQuickAdd}
            disabled={adding}
            className="w-full py-2 bg-[var(--bg)] text-[var(--primary)] text-[11px] font-semibold uppercase tracking-wider rounded-[4px] hover:bg-[var(--accent-soft)] transition-colors flex items-center justify-center gap-1.5 shadow-md active:scale-98 transition-transform"
          >
            {adding ? (
              <>
                <Loader2 size={12} className="animate-spin" />
                Adding...
              </>
            ) : (
              <>
                <ShoppingBag size={12} />
                Quick Add
              </>
            )}
          </button>
        </div>
      </div>

      {/* Content - Dense & Intentional */}
      <div className="p-3 flex flex-col flex-1 justify-between gap-2 bg-[var(--surface)]">
        <div>
          {/* Brand/Collection (Small, Muted) */}
          <div className="text-[10px] uppercase tracking-wider text-[var(--text-soft)] mb-0.5 font-medium">
            Atelier Boutique
          </div>
          {/* Title - Playfair Serif font for elegant look */}
          <h3 className="text-sm font-serif font-semibold text-[var(--text)] line-clamp-2 leading-tight group-hover:text-[var(--accent)] transition-colors mb-1">
            {title}
          </h3>
        </div>

        <div className="flex items-center justify-between gap-1.5 mt-auto pt-1 border-t border-[var(--border)]/45">
          {/* Pricing */}
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className={`text-sm font-bold ${onPromotion ? "text-[var(--accent)]" : "text-[var(--text)]"}`}>
                {siteWideDisplayPrice != null
                  ? formatPrice(siteWideDisplayPrice)
                  : price
                    ? formatPrice(price)
                    : "Contact"}
              </span>
              {siteWideDisplayPrice != null && price ? (
                <span className="text-[10px] text-[var(--text-soft)] line-through">
                  {formatPrice(price)}
                </span>
              ) : hasDiscount ? (
                <span className="text-[10px] text-[var(--text-soft)] line-through">
                  {formatPrice(originalPrice)}
                </span>
              ) : null}
            </div>
            {hasSiteWideDiscount && (
              <span className="block text-[9px] font-semibold text-[var(--accent)] mt-0.5">
                {siteWideDisplayPrice != null
                  ? t("siteWideDiscount.estimatedPrice")
                  : t("siteWideDiscount.checkoutOffer", { value: siteWideDiscountValue })}
              </span>
            )}
          </div>

          {/* Rating */}
          <div className="flex items-center gap-1">
            <Star size={11} fill="var(--border-strong)" className="text-[var(--border-strong)]" />
            <span className="text-[10px] font-bold text-[var(--text)]">{formatRating(ratingAverage)}</span>
            <span className="text-[9px] text-[var(--text-soft)]">({ratingCount || 0})</span>
          </div>
        </div>
      </div>
    </div>
  );
};
