import React from "react";
import { useTranslation } from "react-i18next";
import type { CartItemResponse } from "../types/index";
import { Trash2 } from "lucide-react";
import "./CartItem.css";

interface CartItemComponentProps {
  item: CartItemResponse;
  onUpdateQuantity: (newQuantity: number) => void;
  onRemove: () => void;
  onToggleSelect?: (productId: string, variantId: string) => void;
  isLoading?: boolean;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);

export const CartItemComponent: React.FC<CartItemComponentProps> = ({
  item,
  onUpdateQuantity,
  onRemove,
  onToggleSelect,
  isLoading = false,
}) => {
  const { t } = useTranslation();

  const handleQuantityChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newQuantity = parseInt(event.target.value, 10);
    if (newQuantity > 0) onUpdateQuantity(newQuantity);
  };

  return (
    <div className="flex flex-col sm:grid sm:grid-cols-12 gap-4 items-center p-4 bg-[var(--surface)] transition-opacity duration-200" style={{ opacity: isLoading ? 0.6 : 1 }}>
      <div className="w-full sm:col-span-1 flex items-center justify-start">
        <button
          type="button"
          disabled={isLoading}
          onClick={() => onToggleSelect?.(item.productId, item.variantId)}
          className={`w-5 h-5 flex items-center justify-center bg-transparent border border-solid rounded-[3px] text-xs font-bold text-[var(--primary)] cursor-pointer ${item.selected ? "border-[var(--primary)]" : "border-[var(--border)] hover:border-[var(--border-strong)]"}`}
          aria-label={t("common.selected")}
        >
          {item.selected ? "✓" : ""}
        </button>
      </div>

      <div className="w-full sm:col-span-6 flex items-start gap-3">
        <div className="w-14 aspect-[3/4] bg-[var(--surface-2)] rounded-[4px] overflow-hidden border border-[var(--border)] flex-shrink-0">
          <img src={item.imageUrl} alt={item.productName} className="w-full h-full object-cover" />
        </div>
        <div className="min-w-0">
          <h3 className="text-xs font-serif font-bold text-[var(--text)] line-clamp-2 leading-tight">
            {item.productName}
          </h3>
          <p className="text-[10px] text-[var(--text-soft)] uppercase tracking-wider font-semibold mt-1">
            {t("product.detail.variantInfo")}: {item.variantId.split("-").pop() || t("common.default")}
          </p>
          <p className="text-xs font-bold text-[var(--accent)] mt-1 sm:hidden">
            {t("product.detail.price")}: {formatCurrency(item.price)}
          </p>
        </div>
      </div>

      <div className="w-full sm:col-span-3 flex sm:justify-center items-center justify-between gap-2.5">
        <span className="text-xs text-[var(--text-soft)] sm:hidden">{t("common.quantity")}:</span>
        <div className="flex items-stretch border border-solid border-[var(--border)] rounded-[4px] bg-[var(--surface-2)] h-8">
          <button
            type="button"
            onClick={() => item.quantity > 1 && onUpdateQuantity(item.quantity - 1)}
            disabled={isLoading || item.quantity === 1}
            className="w-7 flex items-center justify-center text-xs font-bold bg-transparent border-none cursor-pointer hover:bg-[var(--border)] disabled:opacity-40 transition-colors"
            aria-label={t("common.decreaseQuantity", { defaultValue: "Decrease quantity" })}
          >
            -
          </button>
          <input
            type="number"
            min="1"
            max="999"
            value={item.quantity}
            onChange={handleQuantityChange}
            disabled={isLoading}
            className="w-10 text-center text-xs font-bold bg-transparent border-none outline-none text-[var(--text)]"
          />
          <button
            type="button"
            onClick={() => onUpdateQuantity(item.quantity + 1)}
            disabled={isLoading}
            className="w-7 flex items-center justify-center text-xs font-bold bg-transparent border-none cursor-pointer hover:bg-[var(--border)] transition-colors"
            aria-label={t("common.increaseQuantity", { defaultValue: "Increase quantity" })}
          >
            +
          </button>
        </div>
      </div>

      <div className="w-full sm:col-span-2 text-right flex sm:block items-center justify-between">
        <span className="text-xs text-[var(--text-soft)] sm:hidden">{t("common.total")}:</span>
        <span className="text-xs font-bold text-[var(--text)]">{formatCurrency(item.totalPrice)}</span>
      </div>

      <div className="w-full sm:col-span-12 flex justify-end pt-2 border-t border-dashed border-[var(--border)]/35 sm:border-none sm:pt-0 sm:absolute sm:right-6">
        <button
          onClick={onRemove}
          disabled={isLoading}
          className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-soft)] hover:text-red-500 bg-transparent border-none cursor-pointer p-1"
          aria-label={t("cart.remove")}
        >
          <Trash2 size={11} />
          {t("cart.remove")}
        </button>
      </div>
    </div>
  );
};
