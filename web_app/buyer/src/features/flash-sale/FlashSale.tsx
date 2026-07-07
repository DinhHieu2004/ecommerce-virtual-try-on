import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Zap, ArrowRight } from "lucide-react";
import { Card } from "../../shared/ui/Card";
import { Button } from "../../shared/ui/Button";
import { fetchProducts } from "./api/productApi";
import type { Product } from "./types";

const formatPrice = (price: number) =>
    new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(price);

export const FlashSale = () => {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const loadDiscountedProducts = async () => {
            try {
                setLoading(true);
                setError(null);
                const result = await fetchProducts(1, 20);
                setProducts(result.data.filter((item) => item.onPromotion).slice(0, 4));
            } catch (err) {
                setError(err instanceof Error ? err.message : t("flashSale.loadError"));
            } finally {
                setLoading(false);
            }
        };

        void loadDiscountedProducts();
    }, []);

    if (loading) {
        return (
            <section className="py-4">
                <div className="flex items-center justify-between mb-4">
                    <div className="h-6 w-36 bg-[var(--surface-2)] rounded animate-pulse" />
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map((item) => (
                        <div key={item} className="h-[280px] bg-[var(--surface-2)] rounded-[var(--radius-lg)] animate-pulse" />
                    ))}
                </div>
            </section>
        );
    }

    if (error || products.length === 0) {
        return null;
    }

    return (
        <section className="py-4">
            <div className="flex items-end justify-between mb-4">
                <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-1 text-[var(--accent)] font-semibold uppercase tracking-wider text-[10px]">
                        <Zap size={12} fill="currentColor" />
                        {t("flashSale.title")}
                    </div>
                    <h2 className="text-lg font-bold text-[var(--text)] tracking-tight">
                        {t("flashSale.dontMiss")}
                    </h2>
                </div>
                <Button 
                    variant="ghost" 
                    size="sm" 
                    className="group text-[var(--accent)] hover:bg-[var(--accent-soft)] font-medium text-xs rounded-sm"
                    onClick={() => navigate("/search?onPromotion=true")}
                >
                    {t("common.viewAll")} <ArrowRight size={14} className="ml-1 group-hover:translate-x-0.5 transition-transform" />
                </Button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {products.map((product) => {
                    const discount = product.originalPriceFrom && product.priceFrom 
                        ? Math.round(((product.originalPriceFrom - product.priceFrom) / product.originalPriceFrom) * 100)
                        : 0;

                    return (
                        <Card
                            key={product.productId}
                            hoverable
                            className="group flex flex-col h-full overflow-hidden"
                            onClick={() => navigate(`/product/${product.productId}`)}
                        >
                            <div className="relative aspect-square overflow-hidden bg-[var(--surface-2)] border-b border-[var(--border)]">
                                <img 
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 select-none" 
                                    src={product.imageUrl || ''} 
                                    alt={product.productName} 
                                />
                                {discount > 0 && (
                                    <div className="absolute top-2 left-2 bg-[var(--accent)] text-white text-[9px] font-bold px-1.5 py-0.5 rounded-[2px] shadow-sm">
                                        -{discount}%
                                    </div>
                                )}
                            </div>
                            
                            <div className="p-3.5 flex flex-col flex-1 gap-2">
                                <h3 className="text-xs font-medium text-[var(--text)] line-clamp-1 group-hover:text-[var(--accent)] transition-colors leading-tight">
                                    {product.productName}
                                </h3>
                                
                                <div className="mt-auto">
                                    <div className="flex items-baseline gap-1.5 mb-2">
                                        <span className="text-sm font-bold text-[var(--accent)]">
                                            {product.priceFrom ? formatPrice(product.priceFrom) : t("common.contact")}
                                        </span>
                                        {product.originalPriceFrom && product.originalPriceFrom > product.priceFrom! && (
                                            <span className="text-[10px] text-[var(--text-soft)] line-through decoration-[var(--accent-rose)]/40">
                                                {formatPrice(product.originalPriceFrom)}
                                            </span>
                                        )}
                                    </div>
                                    
                                    <div className="w-full bg-[var(--surface-2)] h-1 rounded-full overflow-hidden">
                                        <div className="bg-[var(--accent)] h-full rounded-full" style={{ width: '70%' }} />
                                    </div>
                                    <div className="flex justify-between mt-1">
                                        <span className="text-[9px] font-semibold text-[var(--text-soft)] uppercase tracking-wide">{t("flashSale.limitedStock")}</span>
                                        <span className="text-[9px] font-bold text-[var(--accent)] uppercase tracking-wide">{t("flashSale.left", { count: 12 })}</span>
                                    </div>
                                </div>
                            </div>
                        </Card>
                    );
                })}
            </div>
        </section>
    );
};
