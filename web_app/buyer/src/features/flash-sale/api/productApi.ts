import httpClient from '../../../configurations/httpClient';
import { API } from '../../../configurations/configuration';
import type { ApiResponse, PaginationResult, ProductDetail } from '../types/index';

export const fetchProducts = async (page: number = 1, size: number = 3): Promise<PaginationResult> => {
    try {
        const response = await httpClient.get<ApiResponse<PaginationResult>>(
            `${API.PRODUCT.BASE}?page=${page}&size=${size}`
        );

        if (response.data.code !== 1000) {
            throw new Error(`API returned error code: ${response.data.code}`);
        }

        return response.data.result;
    } catch (error) {
        console.error('Failed to fetch products:', error);
        throw error;
    }
};

export const fetchProductDetail = async (productId: string): Promise<ProductDetail> => {
    try {
        const response = await httpClient.get<ApiResponse<ProductDetail>>(
            `${API.PRODUCT.BASE}/${productId}`
        );

        if (response.data.code !== 1000) {
            throw new Error(`API returned error code: ${response.data.code}`);
        }

        return response.data.result;
    } catch (error) {
        console.error('Failed to fetch product detail:', error);
        throw error;
    }
};
