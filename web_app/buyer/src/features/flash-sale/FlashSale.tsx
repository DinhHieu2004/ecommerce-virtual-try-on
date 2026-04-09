import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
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
                setError(err instanceof Error ? err.message : "Khong the tai danh sach giam gia");
            } finally {
                setLoading(false);
            }
        };

        void loadDiscountedProducts();
    }, []);

    if (loading) {
        return (
            <section
                style={{
                    maxWidth: "1280px",
                    margin: "0 auto",
                    padding: "24px 16px",
                    borderBottom: "1px solid #e5e7eb",
                }}
            >
                <h2 style={{ fontSize: "14px", fontWeight: "600", marginBottom: "16px" }}>Dang giam gia</h2>
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(4, 1fr)",
                        gap: "12px",
                    }}
                >
                    {[1, 2, 3, 4].map((item) => (
                        <Card key={item} style={{ overflow: "hidden" }}>
                            <div style={{ height: "120px", backgroundColor: "#f3f4f6" }} />
                            <div style={{ padding: "12px" }}>
                                <div
                                    style={{
                                        height: "16px",
                                        backgroundColor: "#f3f4f6",
                                        borderRadius: "4px",
                                    }}
                                />
                            </div>
                        </Card>
                    ))}
                </div>
            </section>
        );
    }

    if (error || products.length === 0) {
        return null;
    }

    return (
        <section
            style={{
                maxWidth: "1280px",
                margin: "0 auto",
                padding: "24px 16px",
                borderBottom: "1px solid #e5e7eb",
            }}
        >
            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                    marginBottom: "16px",
                }}
            >
                <div>
                    <h2 style={{ fontSize: "14px", fontWeight: "700", margin: 0 }}>Dang giam gia</h2>
                    <p style={{ fontSize: "12px", color: "#6b7280", margin: "4px 0 0" }}>
                        Cac san pham dang co gia uu dai tren he thong
                    </p>
                </div>
            </div>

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
                        style={{ overflow: "hidden", cursor: "pointer" }}
                        onClick={() => navigate(`/product/${product.productId}`)}
                    >
                        <div
                            style={{
                                height: "120px",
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
                                    whiteSpace: "nowrap",
                                    textOverflow: "ellipsis",
                                }}
                            >
                                {product.productName}
                            </div>
                            <div
                                style={{
                                    marginTop: "8px",
                                    display: "flex",
                                    gap: "8px",
                                    alignItems: "center",
                                    flexWrap: "wrap",
                                }}
                            >
                                <span style={{ fontWeight: "700", color: "#dc2626" }}>
                                    {product.priceFrom ? formatPrice(product.priceFrom) : "Lien he"}
                                </span>
                                {product.originalPriceFrom &&
                                product.priceFrom &&
                                product.originalPriceFrom > product.priceFrom ? (
                                    <span style={{ fontSize: "12px", color: "#999", textDecoration: "line-through" }}>
                                        {formatPrice(product.originalPriceFrom)}
                                    </span>
                                ) : null}
                            </div>
                            <div
                                style={{
                                    marginTop: "6px",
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
                                {product.promotionType === "FLASH_SALE" ? "Flash Sale" : "Sale"}
                            </div>
                            <Button
                                style={{
                                    width: "100%",
                                    marginTop: "8px",
                                    backgroundColor: "#000",
                                    color: "#fff",
                                    border: "none",
                                    padding: "8px 12px",
                                    borderRadius: "6px",
                                    fontSize: "13px",
                                    cursor: "pointer",
                                }}
                            >
                                Xem ngay
                            </Button>
                        </div>
                    </Card>
                ))}
            </div>
        </section>
    );
};
