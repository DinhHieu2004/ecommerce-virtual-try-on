import React, { useState } from 'react';
import { useCart } from '../hooks/useCart';
import './AddToCartButton.css';

interface AddToCartButtonProps {
  productId: string;
  variantId: string;
  quantity?: number;
  onSuccess?: () => void;
  onError?: (error: string) => void;
  showNotification?: boolean;
}

export const AddToCartButton: React.FC<AddToCartButtonProps> = ({
  productId,
  variantId,
  quantity = 1,
  onSuccess,
  onError,
  showNotification = true,
}) => {
  const { addToCart, error } = useCart();
  const [isLoading, setIsLoading] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const handleAddToCart = async () => {
    if (!productId || !variantId) {
      const errorMsg = 'Product information is incomplete';
      if (onError) onError(errorMsg);
      return;
    }

    setIsLoading(true);
    setNotification(null);

    try {
      await addToCart({
        productId,
        variantId,
        quantity,
      });

      if (showNotification) {
        setNotification(`Item added to cart successfully! (${quantity})`);
        setTimeout(() => setNotification(null), 3000);
      }

      if (onSuccess) onSuccess();
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to add item to cart';
      if (onError) onError(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="add-to-cart-wrapper">
      <button
        className="add-to-cart-btn"
        onClick={handleAddToCart}
        disabled={isLoading}
        aria-label="Add to cart"
      >
        {isLoading ? (
          <>
            <span className="loading-spinner-small"></span>
            Adding...
          </>
        ) : (
          <>
            <span className="btn-icon">🛒</span>
            Add to Cart
          </>
        )}
      </button>

      {notification && (
        <div className="notification success">
          <span className="notification-icon">✓</span>
          {notification}
        </div>
      )}

      {error && (
        <div className="notification error">
          <span className="notification-icon">✕</span>
          {error}
        </div>
      )}
    </div>
  );
};

export default AddToCartButton;
