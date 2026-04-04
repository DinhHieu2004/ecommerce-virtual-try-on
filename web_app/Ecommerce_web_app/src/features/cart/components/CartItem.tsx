import React from 'react';
import type { CartItemResponse } from '../types/index';
import './CartItem.css';

interface CartItemComponentProps {
    item: CartItemResponse;
    onUpdateQuantity: (newQuantity: number) => void;
    onRemove: () => void;
    onToggleSelect?: (productId: string, variantId: string) => void;
    isLoading?: boolean;
}

export const CartItemComponent: React.FC<CartItemComponentProps> = ({
    item,
    onUpdateQuantity,
    onRemove,
    onToggleSelect,
    isLoading = false,
}) => {
    const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newQuantity = parseInt(e.target.value, 10);
        if (newQuantity > 0) {
            onUpdateQuantity(newQuantity);
        }
    };

    const handleDecrement = () => {
        if (item.quantity > 1) {
            onUpdateQuantity(item.quantity - 1);
        }
    };

    const handleIncrement = () => {
        onUpdateQuantity(item.quantity + 1);
    };

    const handleCheckboxChange = () => {
        if (onToggleSelect) {
            onToggleSelect(item.productId, item.variantId);
        }
    };

    return (
        <div className="cart-item" style={{ opacity: isLoading ? 0.6 : 1, transition: 'opacity 0.2s ease' }}>
            <div className="cart-item-checkbox">
                <input
                    type="checkbox"
                    id={`select-${item.productId}-${item.variantId}`}
                    checked={item.selected || false}
                    onChange={handleCheckboxChange}
                    disabled={isLoading}
                    className="item-checkbox"
                />
            </div>

            <div className="cart-item-image-container">
                <img src={item.imageUrl} alt={item.productName} className="cart-item-image" />
            </div>

            <div className="cart-item-details">
                <h3 className="cart-item-name">{item.productName}</h3>
                <p className="cart-item-variant">Variant: {item.variantId}</p>
                <p className="cart-item-price">
                    Price: <span className="price">${item.price.toFixed(2)}</span>
                </p>
            </div>

            <div className="cart-item-quantity-control">
                <label htmlFor={`quantity-${item.productId}`} className="quantity-label">
                    Quantity:
                </label>
                <div className="quantity-input-group">
                    <button
                        className="quantity-btn"
                        onClick={handleDecrement}
                        disabled={isLoading || item.quantity === 1}
                        aria-label="Decrease quantity"
                    >
                        −
                    </button>
                    <input
                        id={`quantity-${item.productId}`}
                        type="number"
                        min="1"
                        max="999"
                        value={item.quantity}
                        onChange={handleQuantityChange}
                        disabled={isLoading}
                        className="quantity-input"
                    />
                    <button
                        className="quantity-btn"
                        onClick={handleIncrement}
                        disabled={isLoading}
                        aria-label="Increase quantity"
                    >
                        +
                    </button>
                </div>
            </div>

            <div className="cart-item-total">
                <p className="total-label">Total:</p>
                <p className="total-amount">${item.totalPrice.toFixed(2)}</p>
            </div>

            <button
                className="cart-item-remove-btn"
                onClick={onRemove}
                disabled={isLoading}
                aria-label={`Remove ${item.productName}`}
            >
                Remove
            </button>
        </div>
    );
};
