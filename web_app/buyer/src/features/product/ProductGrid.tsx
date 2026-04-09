import { useEffect, useState } from "react";
import { Card } from "../../shared/ui/Card";
import { fetchProducts } from "../flash-sale/api/productApi";
import type { Product } from "../flash-sale/types/index";

interface ProductGridProps {
    onProductClick?: (productId: string) => void;
}

const formatPrice = (price: number) => {
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(price);
};

const getPromotionLabel = (promotionType?: string | null) => {
    return promotionType === "FLASH_SALE" ? "Flash Sale" : "Sale";
};

export const ProductGrid = ({ onProductClick }: ProductGridProps) => {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const loadProducts = async () => {
            try {
                setLoading(true);
                setError(null);
                const result = await fetchProducts(1, 8);
                setProducts(result.data);
            } catch (err) {
                setError(err instanceof Error ? err.message : "Failed to load products");
                console.error("Error loading products:", err);
            } finally {
                setLoading(false);
            }
        };

        loadProducts();
    }, []);

    return (
        <section
            style={{
                maxWidth: "1280px",
                margin: "0 auto",
                padding: "24px 16px 80px",
            }}
        >
            <h2 style={{ fontSize: "14px", fontWeight: "600", marginBottom: "16px" }}>
                Gợi ý cho bạn
            </h2>

            {error && (
                <div
                    style={{
                        padding: "12px 16px",
                        backgroundColor: "#fee2e2",
                        color: "#991b1b",
                        borderRadius: "6px",
                        marginBottom: "16px",
                        fontSize: "13px",
                    }}
                >
                    {error}
                </div>
            )}

            {loading && (
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(4, 1fr)",
                        gap: "12px",
                    }}
                >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                        <Card key={i} style={{ overflow: "hidden" }}>
                            <div
                                style={{
                                    height: "150px",
                                    backgroundColor: "#f3f4f6",
                                    animation: "pulse 2s infinite",
                                }}
                            />
                            <div style={{ padding: "12px" }}>
                                <div
                                    style={{
                                        height: "16px",
                                        backgroundColor: "#f3f4f6",
                                        borderRadius: "4px",
                                        marginBottom: "8px",
                                    }}
                                />
                                <div
                                    style={{
                                        height: "14px",
                                        backgroundColor: "#f3f4f6",
                                        borderRadius: "4px",
                                        width: "60%",
                                    }}
                                />
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            {!loading && (
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(4, 1fr)",
                        gap: "12px",
                    }}
                >
                    {products.map((product) => (
                        <Card
                            key={product.productId}
                            style={{
                                overflow: "hidden",
                                cursor: "pointer",
                                transition: "all 0.2s",
                            }}
                            onClick={() => onProductClick?.(product.productId)}
                            onMouseEnter={(e) => {
                                (e.currentTarget as HTMLDivElement).style.boxShadow =
                                    "0 2px 8px rgba(0,0,0,0.1)";
                            }}
                            onMouseLeave={(e) => {
                                (e.currentTarget as HTMLDivElement).style.boxShadow = "";
                            }}
                        >
                            <div
                                style={{
                                    height: "150px",
                                    backgroundColor: "#f3f4f6",
                                    backgroundImage: `url(${product.imageUrl})`,
                                    backgroundSize: "cover",
                                    backgroundPosition: "center",
                                }}
                            />
                            <div style={{ padding: "12px" }}>
                                <div
                                    style={{
                                        fontSize: "13px",
                                        fontWeight: "500",
                                        color: "#000",
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                        whiteSpace: "nowrap",
                                    }}
                                >
                                    {product.productName}
                                </div>
                                <div style={{ marginTop: "8px", display: "grid", gap: "4px" }}>
                                    <div
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "8px",
                                            flexWrap: "wrap",
                                        }}
                                    >
                                        <span
                                            style={{
                                                fontSize: "13px",
                                                fontWeight: "700",
                                                color: product.onPromotion ? "#dc2626" : "#000",
                                            }}
                                        >
                                            {product.priceFrom ? formatPrice(product.priceFrom) : "Liên hệ"}
                                        </span>
                                        {product.onPromotion &&
                                        product.originalPriceFrom &&
                                        product.priceFrom &&
                                        product.originalPriceFrom > product.priceFrom ? (
                                            <span
                                                style={{
                                                    fontSize: "11px",
                                                    color: "#9ca3af",
                                                    textDecoration: "line-through",
                                                }}
                                            >
                                                {formatPrice(product.originalPriceFrom)}
                                            </span>
                                        ) : null}
                                    </div>
                                    {product.onPromotion ? (
                                        <div
                                            style={{
                                                display: "inline-flex",
                                                width: "fit-content",
                                                padding: "2px 8px",
                                                borderRadius: "999px",
                                                backgroundColor: "#fee2e2",
                                                color: "#b91c1c",
                                                fontSize: "10px",
                                                fontWeight: "700",
                                                letterSpacing: "0.04em",
                                                textTransform: "uppercase",
                                            }}
                                        >
                                            {getPromotionLabel(product.promotionType)}
                                        </div>
                                    ) : null}
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </section>
    );
};
