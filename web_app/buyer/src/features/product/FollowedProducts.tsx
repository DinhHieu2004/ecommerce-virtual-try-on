import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type { Product } from "../flash-sale/types";
import { ProductCard } from "./ProductCard";

export const FollowedProducts = () => {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const loadFollowedProducts = async () => {
            try {
                setLoading(true);
                const response = await httpClient.get<{ result: Product[] }>(API.SEARCH.FOLLOWED_PRODUCTS);
                if (response.data.result) {
                    setProducts(response.data.result);
                }
            } catch (error) {
                console.error("Failed to load followed products", error);
            } finally {
                setLoading(false);
            }
        };

        loadFollowedProducts();
    }, []);

    if (loading) {
        return (
            <div className="py-6 text-xs text-[var(--text-soft)] smooth-pulse">
                Đang tải sản phẩm từ cửa hàng bạn theo dõi...
            </div>
        );
    }
    
    if (products.length === 0) {
        return null;
    }

    return (
        <section className="py-6">
            <h2 className="text-sm font-semibold text-[var(--text)] mb-4 tracking-tight">
                Sản phẩm từ cửa hàng bạn theo dõi
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {products.map((product) => (
                    <ProductCard
                        key={product.productId}
                        title={product.productName}
                        imageUrl={product.imageUrl}
                        price={product.priceFrom}
                        originalPrice={product.originalPriceFrom}
                        ratingAverage={product.ratingAverage}
                        ratingCount={product.ratingCount}
                        promotionType={product.promotionType}
                        onPromotion={product.onPromotion}
                        onClick={() => navigate(`/product/${product.productId}`)}
                    />
                ))}
            </div>
        </section>
    );
};
