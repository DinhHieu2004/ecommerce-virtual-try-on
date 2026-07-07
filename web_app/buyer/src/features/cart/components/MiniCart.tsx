import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCart } from '../hooks/useCart';
import { ShoppingBag } from 'lucide-react';
import './MiniCart.css';

export const MiniCart: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { cart, loading, fetchCart } = useCart();
  const [displayCount, setDisplayCount] = useState(0);

  useEffect(() => {
    if (cart?.items) {
      const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
      setDisplayCount(count);
    } else {
      setDisplayCount(0);
    }
  }, [cart]);

  const handleClick = () => {
    navigate('/cart');
    fetchCart();
  };

  const hasItems = displayCount > 0;

  return (
    <button
      className="relative p-2.5 text-[var(--text-muted)] hover:text-[var(--primary)] transition-all cursor-pointer bg-transparent border-none outline-none flex items-center justify-center"
      onClick={handleClick}
      title={t('cart.miniTitle', { count: displayCount })}
      disabled={loading}
    >
      <ShoppingBag size={18} />
      {hasItems && (
        <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 flex items-center justify-center bg-[var(--accent)] text-[#FAF7F2] text-[9px] font-bold rounded-full shadow-sm animate-fade-in">
          {displayCount > 99 ? '99+' : displayCount}
        </span>
      )}
    </button>
  );
};

export default MiniCart;
