import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Header } from '../../header/Header';
import { useCart } from '../hooks/useCart';
import { CartItemComponent } from './CartItem';
import { CartSummary } from './CartSummary';
import { saveOrderDraft } from '../../order/utils/orderDraft';
import { createCartOrderDraft } from '../../order/utils/draftFactory';
import './CartPage.css';

export const CartPage: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { cart, loading, error, removeItem, updateQuantity, clearCartItems, fetchCart, toggleItemSelection, selectAllItems, deselectAllItems } = useCart();
    const [operationLoading, setOperationLoading] = useState(false);
    const [checkoutError, setCheckoutError] = useState<string | null>(null);

    // Fetch cart on page load
    useEffect(() => {
        fetchCart();
    }, [fetchCart]);

    const handleUpdateQuantity = async (productId: string, variantId: string, newQuantity: number) => {
        setOperationLoading(true);
        try {
            await updateQuantity({
                productId,
                variantId,
                newQuantity,
            });
        } finally {
            setOperationLoading(false);
        }
    };

    const handleRemoveItem = async (productId: string, variantId: string) => {
        const shouldRemove = window.confirm(t('common.confirmRemove'));
        if (shouldRemove) {
            setOperationLoading(true);
            try {
                await removeItem({
                    productId,
                    variantId,
                });
            } finally {
                setOperationLoading(false);
            }
        }
    };

    const handleClearCart = async () => {
        const shouldClear = window.confirm(t('common.confirmClear'));
        if (shouldClear) {
            setOperationLoading(true);
            try {
                await clearCartItems();
            } finally {
                setOperationLoading(false);
            }
        }
    };

    const handleCheckout = async () => {
        if (!cart || cart.items.length === 0) {
            return;
        }

        const checkoutItems = cart.items.filter(item => item.selected);
        const itemsToOrder = checkoutItems.length > 0 ? checkoutItems : cart.items;

        setOperationLoading(true);
        setCheckoutError(null);
        try {
            const draft = await createCartOrderDraft(
                itemsToOrder.map(item => ({
                    productId: item.productId,
                    variantId: item.variantId,
                    quantity: item.quantity,
                    productName: item.productName,
                    imageUrl: item.imageUrl,
                    price: item.price,
                }))
            );

            saveOrderDraft(draft);
            navigate('/order', { state: { draft } });
        } catch (error) {
            setCheckoutError(error instanceof Error ? error.message : t('cart.prepareError'));
        } finally {
            setOperationLoading(false);
        }
    };

    const handleContinueShopping = () => {
        navigate('/');
    };

    const handleToggleItemSelect = (productId: string, variantId: string) => {
        toggleItemSelection(productId, variantId);
    };

    // Calculate selected items count and price
    const selectedItems = cart?.items.filter(item => item.selected).length || 0;
    const selectedPrice = cart?.items
        .filter(item => item.selected)
        .reduce((sum, item) => sum + item.totalPrice, 0) || 0;

    // Check if all items are selected
    const allItemsSelected = cart && cart.items.length > 0 && selectedItems === cart.items.length;

    const handleSelectAllClick = () => {
        if (allItemsSelected) {
            deselectAllItems();
        } else {
            selectAllItems();
        }
    };

    if (loading) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
                <Header />
                <div className="cart-page">
                    <div className="cart-loading">
                        <div className="loading-spinner"></div>
                        <p>{t('cart.loading')}</p>
                    </div>
                </div>
            </div>
        );
    }

    const isEmpty = !cart || !cart.items || cart.items.length === 0;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
            <Header />
            <div className="cart-page" style={{ flex: 1, overflowY: 'auto' }}>
                <div className="cart-container">
                    <div className="cart-header">
                        <h1 className="cart-title">{t('cart.pageTitle')}</h1>
                        {!isEmpty && (
                            <button
                                className="clear-cart-btn"
                                onClick={handleClearCart}
                                disabled={operationLoading}
                            >
                                {t('cart.clearAll')}
                            </button>
                        )}
                    </div>

                    {(error || checkoutError) && (
                        <div className="cart-error">
                            <p>{checkoutError || error}</p>
                            <button onClick={() => window.location.reload()}>{t('common.retry')}</button>
                        </div>
                    )}

                    <div className="cart-content">
                        <div className="cart-items-container">
                            {isEmpty ? (
                                <div className="empty-cart">
                                    <div className="empty-cart-icon">🛒</div>
                                    <h2>{t('cart.empty')}</h2>
                                    <p>{t('cart.emptyMessage')}</p>
                                    <button
                                        className="continue-shopping-link"
                                        onClick={handleContinueShopping}
                                    >
                                        {t('common.startShopping')}
                                    </button>
                                </div>
                            ) : (
                                <div className="cart-items-list">
                                    <div className="items-header">
                                        <div className="header-col-checkbox">
                                            <button
                                                className="select-all-btn"
                                                onClick={handleSelectAllClick}
                                                title={allItemsSelected ? t('common.deselectAll') : t('common.selectAll')}
                                            >
                                                {allItemsSelected ? '☑' : '☐'}
                                            </button>
                                        </div>
                                        <div className="header-col-image">{t('cart.itemsHeader')}</div>
                                        <div className="header-col-details"></div>
                                        <div className="header-col-quantity">{t('common.quantity')}</div>
                                        <div className="header-col-total">{t('common.total')}</div>
                                        <div className="header-col-action"></div>
                                    </div>

                                    <div className="items-list">
                                        {cart.items.map((item) => (
                                            <CartItemComponent
                                                key={`${item.productId}-${item.variantId}`}
                                                item={item}
                                                onUpdateQuantity={(newQuantity) =>
                                                    handleUpdateQuantity(item.productId, item.variantId, newQuantity)
                                                }
                                                onRemove={() => handleRemoveItem(item.productId, item.variantId)}
                                                onToggleSelect={handleToggleItemSelect}
                                                isLoading={operationLoading}
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {!isEmpty && (
                            <div className="cart-summary-container">
                                <CartSummary
                                    totalItems={cart.totalItems}
                                    totalPrice={cart.totalPrice}
                                    selectedItems={selectedItems}
                                    selectedPrice={selectedPrice}
                                    isLoading={operationLoading}
                                    onCheckout={handleCheckout}
                                    onContinueShopping={handleContinueShopping}
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CartPage;
