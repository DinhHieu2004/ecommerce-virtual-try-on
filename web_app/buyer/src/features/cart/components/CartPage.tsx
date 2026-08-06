import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Header } from "../../header/Header";
import { useCart } from "../hooks/useCart";
import { CartItemComponent } from "./CartItem";
import { CartSummary } from "./CartSummary";
import { saveOrderDraft } from "../../order/utils/orderDraft";
import { createCartOrderDraft } from "../../order/utils/draftFactory";
import { Trash2, ShoppingBag } from "lucide-react";
import "./CartPage.css";

export const CartPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { cart, loading, error, removeItem, updateQuantity, clearCartItems, fetchCart, toggleItemSelection, selectAllItems, deselectAllItems } = useCart();
  const [operationLoading, setOperationLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const handleUpdateQuantity = async (productId: string, variantId: string, newQuantity: number) => {
    setOperationLoading(true);
    try {
      await updateQuantity({ productId, variantId, newQuantity });
    } finally {
      setOperationLoading(false);
    }
  };

  const handleRemoveItem = async (productId: string, variantId: string) => {
    if (!window.confirm(t("common.confirmRemove"))) return;
    setOperationLoading(true);
    try {
      await removeItem({ productId, variantId });
    } finally {
      setOperationLoading(false);
    }
  };

  const handleClearCart = async () => {
    if (!window.confirm(t("common.confirmClear"))) return;
    setOperationLoading(true);
    try {
      await clearCartItems();
    } finally {
      setOperationLoading(false);
    }
  };

  const handleCheckout = async () => {
    if (!cart || cart.items.length === 0) return;

    const checkoutItems = cart.items.filter((item) => item.selected);
    const itemsToOrder = checkoutItems.length > 0 ? checkoutItems : cart.items;

    setOperationLoading(true);
    setCheckoutError(null);
    try {
      const draft = await createCartOrderDraft(
        itemsToOrder.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          productName: item.productName,
          imageUrl: item.imageUrl,
          price: item.price,
        })),
      );

      saveOrderDraft(draft);
      navigate("/order", { state: { draft } });
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : t("cart.prepareError"));
    } finally {
      setOperationLoading(false);
    }
  };

  const selectedItems = cart?.items.filter((item) => item.selected).length || 0;
  const selectedPrice = cart?.items.filter((item) => item.selected).reduce((sum, item) => sum + item.totalPrice, 0) || 0;
  const allItemsSelected = Boolean(cart && cart.items.length > 0 && selectedItems === cart.items.length);
  const isEmpty = !cart || !cart.items || cart.items.length === 0;

  const handleSelectAllClick = () => {
    if (allItemsSelected) {
      deselectAllItems();
    } else {
      selectAllItems();
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col min-h-screen bg-[var(--bg)]">
        <Header />
        <div className="max-w-[1280px] mx-auto px-4 py-24 text-center text-xs text-[var(--text-soft)] animate-pulse">
          {t("cart.loading")}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Header />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 md:px-8 py-6">
        <div className="flex items-end justify-between py-4 border-b border-[var(--border)]/70 mb-6">
          <div>
            <span className="text-[10px] uppercase font-sans tracking-[0.25em] text-[var(--accent)] font-bold block mb-1">
              {t("cart.pageTitle")}
            </span>
            <h1 className="text-3xl font-serif font-bold tracking-tight">{t("cart.title")}</h1>
          </div>
          {!isEmpty && (
            <button
              onClick={handleClearCart}
              disabled={operationLoading}
              className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[var(--text-soft)] hover:text-red-500 bg-transparent border-none cursor-pointer p-0 disabled:opacity-50"
            >
              <Trash2 size={12} />
              {t("cart.clearAll")}
            </button>
          )}
        </div>

        {(error || checkoutError) && (
          <div className="p-4 bg-red-50 text-red-800 border border-red-100 text-xs rounded-[4px] mb-6 flex items-center justify-between">
            <span>{checkoutError || error}</span>
            <button onClick={() => window.location.reload()} className="px-3 py-1 bg-[var(--primary)] text-white text-[10px] uppercase font-bold rounded-[4px] border-none cursor-pointer">
              {t("common.retry")}
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            {isEmpty ? (
              <div className="py-20 text-center flex flex-col items-center justify-center bg-[var(--surface-2)] border border-dashed border-[var(--border)] rounded-[6px] p-6">
                <ShoppingBag size={40} className="text-[var(--text-soft)] mb-4" />
                <h2 className="text-xl font-serif font-bold text-[var(--text)] mb-2">{t("cart.empty")}</h2>
                <p className="text-xs text-[var(--text-soft)] max-w-xs leading-relaxed mb-6">{t("cart.emptyMessage")}</p>
                <button
                  className="px-5 py-2.5 bg-[var(--primary)] text-[#FAF7F2] text-xs font-bold uppercase tracking-wider rounded-[4px] hover:bg-[var(--primary-hover)] transition-colors border-none cursor-pointer shadow-sm"
                  onClick={() => navigate("/")}
                >
                  {t("cart.continueShopping")}
                </button>
              </div>
            ) : (
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[6px] overflow-hidden">
                <div className="hidden sm:grid grid-cols-12 gap-4 px-4 py-3 bg-[var(--surface-2)] border-b border-[var(--border)] text-[10px] uppercase font-bold tracking-wider text-[var(--text-soft)]">
                  <div className="col-span-1 flex items-center">
                    <input
                      type="checkbox"
                      checked={allItemsSelected}
                      onChange={handleSelectAllClick}
                      aria-label={allItemsSelected ? t("common.deselectAll") : t("common.selectAll")}
                      className="h-4 w-4 cursor-pointer accent-[var(--primary)] disabled:cursor-not-allowed"
                    />
                  </div>
                  <div className="col-span-5">{t("cart.itemsHeader")}</div>
                  <div className="col-span-2 text-center">{t("common.quantity")}</div>
                  <div className="col-span-2 text-right">{t("common.total")}</div>
                  <div className="col-span-2 text-right">{t("common.actions")}</div>
                </div>

                <div className="divide-y divide-[var(--border)]/50">
                  {cart.items.map((item) => (
                    <CartItemComponent
                      key={`${item.productId}-${item.variantId}`}
                      item={item}
                      onUpdateQuantity={(newQuantity) => handleUpdateQuantity(item.productId, item.variantId, newQuantity)}
                      onRemove={() => handleRemoveItem(item.productId, item.variantId)}
                      onToggleSelect={toggleItemSelection}
                      isLoading={operationLoading}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {!isEmpty && (
            <div className="lg:col-span-4">
              <CartSummary
                totalItems={cart.totalItems}
                totalPrice={cart.totalPrice}
                selectedItems={selectedItems}
                selectedPrice={selectedPrice}
                isLoading={operationLoading}
                onCheckout={handleCheckout}
                onContinueShopping={() => navigate("/")}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default CartPage;
