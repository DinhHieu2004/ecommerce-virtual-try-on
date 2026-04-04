import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import './MiniCart.css';

export const MiniCart: React.FC = () => {
  const navigate = useNavigate();
  const { cart, loading, fetchCart } = useCart();
  const [displayCount, setDisplayCount] = useState(0);

  // Update display count when cart changes
  useEffect(() => {
    if (cart?.items) {
      const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
      setDisplayCount(count);
    }
  }, [cart]);

  const handleClick = () => {
    navigate('/cart');
    // Refresh cart when navigating to it
    fetchCart();
  };

  const hasItems = displayCount > 0;

  return (
    <button
      className={`mini-cart-btn ${hasItems ? 'has-items' : ''}`}
      onClick={handleClick}
      title={`${displayCount} item${displayCount !== 1 ? 's' : ''} in cart`}
      disabled={loading}
    >
      <span className="cart-icon">🛒</span>
      {hasItems && <span className="cart-count">{displayCount > 99 ? '99+' : displayCount}</span>}
    </button>
  );
};

export default MiniCart;
