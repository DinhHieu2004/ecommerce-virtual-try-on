import React from 'react';
import './CartSummary.css';

interface CartSummaryProps {
  totalItems: number;
  totalPrice: number;
  selectedItems?: number;
  selectedPrice?: number;
  isLoading?: boolean;
  onCheckout: () => void;
  onContinueShopping: () => void;
}

export const CartSummary: React.FC<CartSummaryProps> = ({
  totalItems,
  totalPrice,
  selectedItems = 0,
  selectedPrice = 0,
  isLoading = false,
  onCheckout,
  onContinueShopping,
}) => {
  const hasSelection = selectedItems > 0;
  const displayItems = hasSelection ? selectedItems : totalItems;
  const displayPrice = hasSelection ? selectedPrice : totalPrice;

  return (
    <div className="cart-summary">
      <div className="summary-content">
        <div className="summary-section">
          <h3 className="summary-title">Order Summary</h3>
          
          {hasSelection && (
            <div className="summary-row selection-info">
              <span className="summary-label">📋 Selected Items:</span>
              <span className="summary-value">{selectedItems}/{totalItems}</span>
            </div>
          )}

          <div className="summary-row">
            <span className="summary-label">Items:</span>
            <span className="summary-value">{displayItems}</span>
          </div>

          <div className="summary-row">
            <span className="summary-label">Subtotal:</span>
            <span className="summary-value">${displayPrice.toFixed(2)}</span>
          </div>

          <div className="summary-row">
            <span className="summary-label">Shipping:</span>
            <span className="summary-value">Calculated at checkout</span>
          </div>

          <div className="summary-divider"></div>

          <div className="summary-row total-row">
            <span className="summary-label">Total:</span>
            <span className="summary-total">${displayPrice.toFixed(2)}</span>
          </div>
        </div>

        <div className="summary-actions">
          <button
            className="checkout-btn"
            onClick={onCheckout}
            disabled={isLoading || displayItems === 0}
          >
            Proceed to Checkout
          </button>
          
          <button
            className="continue-shopping-btn"
            onClick={onContinueShopping}
            disabled={isLoading}
          >
            Continue Shopping
          </button>
        </div>

        <div className="summary-note">
          <p>✓ Free shipping on orders over $50</p>
          <p>✓ 30-day money-back guarantee</p>
        </div>
      </div>
    </div>
  );
};
