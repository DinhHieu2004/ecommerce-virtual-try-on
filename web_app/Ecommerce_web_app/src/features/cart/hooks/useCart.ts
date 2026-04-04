import { useState, useCallback, useEffect } from 'react';
import type { CartResponse, CartItemAddRequest, CartItemUpdateRequest, CartItemRemoveRequest } from '../types/index';
import { cartApi } from '../api/cartApi';

export const useCart = () => {
    const [cart, setCart] = useState<CartResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Fetch cart
    const fetchCart = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await cartApi.getCart();
            setCart(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to fetch cart');
            setCart(null);
        } finally {
            setLoading(false);
        }
    }, []);

    // Add item to cart
    const addToCart = useCallback(async (request: CartItemAddRequest) => {
        setError(null);
        try {
            await cartApi.addItemToCart(request);
            await fetchCart(); // Refresh cart
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to add item to cart');
        }
    }, [fetchCart]);

    // Update item quantity (optimistic update)
    const updateQuantity = useCallback(async (request: CartItemUpdateRequest) => {
        setError(null);
        const previousCart = cart;
        
        try {
            // Optimistic update - update state immediately
            if (cart) {
                const updatedItems = cart.items.map(item =>
                    item.productId === request.productId && item.variantId === request.variantId
                        ? {
                            ...item,
                            quantity: request.newQuantity,
                            totalPrice: item.price * request.newQuantity,
                        }
                        : item
                );
                
                const newTotalItems = updatedItems.reduce((sum, item) => sum + item.quantity, 0);
                const newTotalPrice = updatedItems.reduce((sum, item) => sum + item.totalPrice, 0);
                
                setCart({
                    ...cart,
                    items: updatedItems,
                    totalItems: newTotalItems,
                    totalPrice: newTotalPrice,
                });
            }
            
            // Call API
            await cartApi.updateItemInCart(request);
        } catch (err) {
            // Revert on error
            if (previousCart) {
                setCart(previousCart);
            }
            setError(err instanceof Error ? err.message : 'Failed to update item');
        }
    }, [cart]);

    // Remove item from cart (optimistic update)
    const removeItem = useCallback(async (request: CartItemRemoveRequest) => {
        setError(null);
        const previousCart = cart;
        
        try {
            // Optimistic update - remove immediately from UI
            if (cart) {
                const updatedItems = cart.items.filter(item =>
                    !(item.productId === request.productId && item.variantId === request.variantId)
                );
                
                const newTotalItems = updatedItems.reduce((sum, item) => sum + item.quantity, 0);
                const newTotalPrice = updatedItems.reduce((sum, item) => sum + item.totalPrice, 0);
                
                setCart({
                    ...cart,
                    items: updatedItems,
                    totalItems: newTotalItems,
                    totalPrice: newTotalPrice,
                });
            }
            
            // Call API
            await cartApi.removeItemFromCart(request);
        } catch (err) {
            // Revert on error
            if (previousCart) {
                setCart(previousCart);
            }
            setError(err instanceof Error ? err.message : 'Failed to remove item');
        }
    }, [cart]);

    // Clear cart (optimistic update)
    const clearCartItems = useCallback(async () => {
        setError(null);
        const previousCart = cart;
        
        try {
            // Optimistic update
            setCart(previousCart ? {
                ...previousCart,
                items: [],
                totalItems: 0,
                totalPrice: 0,
            } : null);
            
            // Call API
            await cartApi.clearCart();
        } catch (err) {
            // Revert on error
            if (previousCart) {
                setCart(previousCart);
            }
            setError(err instanceof Error ? err.message : 'Failed to clear cart');
        }
    }, [cart]);

    // Toggle item selection
    const toggleItemSelection = useCallback((productId: string, variantId: string) => {
        setCart(prevCart => {
            if (!prevCart) return prevCart;
            
            return {
                ...prevCart,
                items: prevCart.items.map(item =>
                    item.productId === productId && item.variantId === variantId
                        ? { ...item, selected: !item.selected }
                        : item
                ),
            };
        });
    }, []);

    // Select all items
    const selectAllItems = useCallback(() => {
        setCart(prevCart => {
            if (!prevCart) return prevCart;
            
            return {
                ...prevCart,
                items: prevCart.items.map(item => ({ ...item, selected: true })),
            };
        });
    }, []);

    // Deselect all items
    const deselectAllItems = useCallback(() => {
        setCart(prevCart => {
            if (!prevCart) return prevCart;
            
            return {
                ...prevCart,
                items: prevCart.items.map(item => ({ ...item, selected: false })),
            };
        });
    }, []);

    // Fetch cart on mount
    useEffect(() => {
        fetchCart();
    }, [fetchCart]);

    return {
        cart,
        loading,
        error,
        fetchCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCartItems,
        toggleItemSelection,
        selectAllItems,
        deselectAllItems,
    };
};
