import React from "react";
import { useTranslation } from "react-i18next";
import "./CartSummary.css";

interface CartSummaryProps {
  totalItems: number;
  totalPrice: number;
  selectedItems?: number;
  selectedPrice?: number;
  isLoading?: boolean;
  onCheckout: () => void;
  onContinueShopping: () => void;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);

export const CartSummary: React.FC<CartSummaryProps> = ({
  totalItems,
  totalPrice,
  selectedItems = 0,
  selectedPrice = 0,
  isLoading = false,
  onCheckout,
  onContinueShopping,
}) => {
  const { t } = useTranslation();
  const hasSelection = selectedItems > 0;
  const displayItems = hasSelection ? selectedItems : totalItems;
  const displayPrice = hasSelection ? selectedPrice : totalPrice;

  return (
    <div className="cart-summary bg-[var(--surface-2)] border border-[var(--border)] rounded-[6px] p-6 shadow-sm">
      <div className="space-y-4">
        <h3 className="text-sm uppercase font-bold tracking-widest text-[var(--accent)] border-b border-[var(--border)] pb-2 mb-3">
          {t("order.summary")}
        </h3>

        {hasSelection && (
          <div className="flex justify-between items-center text-xs font-semibold text-[var(--text-muted)] bg-[var(--surface)] p-2 rounded-[4px]">
            <span>{t("cart.selectedToBuy")}</span>
            <span>{selectedItems}/{totalItems} {t("common.products").toLowerCase()}</span>
          </div>
        )}

        <div className="flex justify-between items-center text-xs text-[var(--text-muted)]">
          <span>{t("cart.totalQuantity")}</span>
          <span className="font-bold text-[var(--text)]">{displayItems}</span>
        </div>

        <div className="flex justify-between items-center text-xs text-[var(--text-muted)]">
          <span>{t("cart.subtotal")}:</span>
          <span className="font-bold text-[var(--text)]">{formatCurrency(displayPrice)}</span>
        </div>

        <div className="flex justify-between items-center text-xs text-[var(--text-muted)]">
          <span>{t("cart.shipping")}:</span>
          <span className="text-[10px] uppercase font-bold text-[var(--text-soft)]">{t("cart.checkoutShippingNote")}</span>
        </div>

        <div className="border-t border-dashed border-[var(--border)] pt-4 flex justify-between items-baseline">
          <span className="text-sm font-bold text-[var(--text)]">{t("cart.total")}:</span>
          <span className="text-xl font-bold text-[var(--accent)]">{formatCurrency(displayPrice)}</span>
        </div>

        <div className="space-y-2 pt-4">
          <button
            onClick={onCheckout}
            disabled={isLoading || displayItems === 0}
            className="w-full py-3 px-4 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[#FAF7F2] text-xs font-bold uppercase tracking-wider rounded-[4px] disabled:bg-[var(--border)] disabled:text-[var(--text-soft)] disabled:cursor-not-allowed transition-colors border-none shadow-sm cursor-pointer"
          >
            {t("cart.checkout")}
          </button>

          <button
            onClick={onContinueShopping}
            disabled={isLoading}
            className="w-full py-3 px-4 bg-transparent border border-solid border-[var(--primary)] hover:bg-[var(--surface)] text-[var(--primary)] text-xs font-bold uppercase tracking-wider rounded-[4px] transition-colors cursor-pointer"
          >
            {t("cart.continueShopping")}
          </button>
        </div>

        <div className="text-[10px] text-[var(--text-soft)] leading-relaxed space-y-1 pt-2 border-t border-[var(--border)]/40">
          <p>{t("cart.freeShippingNote")}</p>
          <p>{t("cart.sizeExchangeNote")}</p>
        </div>
      </div>
    </div>
  );
};

export default CartSummary;
