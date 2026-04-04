import httpClient from '../../../configurations/httpClient';
import { API } from '../../../configurations/configuration';
import {
    type CartResponse,
    type CartItemAddRequest,
    type CartItemUpdateRequest,
    type CartItemRemoveRequest,
    type ApiResponse,
    type CartResponseRaw,
    type CartItemResponse,
    CartStatusResponse
} from '../types/index';
import { fetchProductDetail } from '../../flash-sale/api/productApi';

const enrichCartItems = async (rawItems: any[]): Promise<CartItemResponse[]> => {
    const enrichedItems = await Promise.all(
        rawItems.map(async (item) => {
            try {
                const product = await fetchProductDetail(item.productId);

                // Find the variant to get price and image
                const variant = product.variants.find(v => v.variantId === item.variantId);
                const productImage = product.images?.[0]?.imageUrl || '';
                const variantImage = variant?.variantImage || productImage;
                const price = variant?.price || 0;
                const totalPrice = price * item.quantity;

                return {
                    ...item,
                    productName: product.productName,
                    imageUrl: variantImage,
                    price,
                    totalPrice,
                };
            } catch (error) {
                console.error(`Failed to enrich cart item ${item.productId}:`, error);
                // Return item with fallback values
                return {
                    ...item,
                    productName: 'Product',
                    imageUrl: '',
                    price: 0,
                    totalPrice: 0,
                };
            }
        })
    );

    return enrichedItems;
};

// Cart API Service
export const cartApi = {
    // Get current user's cart
    getCart: async (): Promise<CartResponse> => {
        try {
            const response = await httpClient.get<ApiResponse<CartResponseRaw>>(`${API.CART.BASE}/`);

            if (response.data.code !== 1000) {
                throw new Error(`API returned error code: ${response.data.code}`);
            }

            const rawCart = response.data.result;
            if (!rawCart || !rawCart.items) {
                return {
                    cartId: '',
                    userId: '',
                    status: CartStatusResponse.ACTIVE,
                    items: [],
                    totalItems: 0,
                    totalPrice: 0,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                };
            }

            // Enrich cart items with product details
            const enrichedItems = await enrichCartItems(rawCart.items);

            const totalItems = enrichedItems.reduce((sum, item) => sum + item.quantity, 0);
            const totalPrice = enrichedItems.reduce((sum, item) => sum + item.totalPrice, 0);

            return {
                cartId: rawCart.cartId,
                userId: rawCart.userId,
                status: (rawCart.status as any) || CartStatusResponse.ACTIVE,
                items: enrichedItems,
                totalItems,
                totalPrice,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };
        } catch (error) {
            console.error('Failed to get cart:', error);
            throw error;
        }
    },

    // Add item to cart
    addItemToCart: async (request: CartItemAddRequest): Promise<ApiResponse<void>> => {
        try {
            const response = await httpClient.post<ApiResponse<void>>(
                API.CART.ITEMS,
                request
            );

            if (response.data.code !== 1000) {
                throw new Error(`API returned error code: ${response.data.code}`);
            }

            return response.data;
        } catch (error) {
            console.error('Failed to add item to cart:', error);
            throw error;
        }
    },

    // Update item quantity in cart
    updateItemInCart: async (request: CartItemUpdateRequest): Promise<ApiResponse<void>> => {
        try {
            const response = await httpClient.put<ApiResponse<void>>(
                API.CART.ITEMS,
                request
            );

            if (response.data.code !== 1000) {
                throw new Error(`API returned error code: ${response.data.code}`);
            }

            return response.data;
        } catch (error) {
            console.error('Failed to update item in cart:', error);
            throw error;
        }
    },

    // Remove item from cart
    removeItemFromCart: async (request: CartItemRemoveRequest): Promise<ApiResponse<void>> => {
        try {
            const response = await httpClient.delete<ApiResponse<void>>(
                API.CART.ITEMS,
                { data: request }
            );

            if (response.data.code !== 1000) {
                throw new Error(`API returned error code: ${response.data.code}`);
            }

            return response.data;
        } catch (error) {
            console.error('Failed to remove item from cart:', error);
            throw error;
        }
    },

    // Clear entire cart
    clearCart: async (): Promise<ApiResponse<void>> => {
        try {
            const response = await httpClient.delete<ApiResponse<void>>(API.CART.BASE);

            if (response.data.code !== 1000) {
                throw new Error(`API returned error code: ${response.data.code}`);
            }

            return response.data;
        } catch (error) {
            console.error('Failed to clear cart:', error);
            throw error;
        }
    },
};
