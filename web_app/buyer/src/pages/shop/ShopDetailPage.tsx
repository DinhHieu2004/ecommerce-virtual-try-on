import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Header } from "../../features/header/Header";
import { useChat } from "../../features/chat";
import { fetchShopDetail, fetchShopProducts } from "../../features/shop/api";
import type { ShopDetail } from "../../features/shop/types";
import type { Product } from "../../features/flash-sale/types";

const formatPrice = (price?: number | null) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(price ?? 0);

const formatRating = (value?: number | null) => (value && value > 0 ? value.toFixed(1) : "0.0");

export const ShopDetailPage = () => {
  const navigate = useNavigate();
  const { shopId } = useParams<{ shopId: string }>();
  const { openChat } = useChat();
  const [shop, setShop] = useState<ShopDetail | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadShop = async () => {
      if (!shopId) {
        setError("Missing shop id.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const [shopDetail, shopProducts] = await Promise.all([
          fetchShopDetail(shopId),
          fetchShopProducts(shopId),
        ]);
        setShop(shopDetail);
        setProducts(shopProducts.data);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Khong the tai thong tin shop.");
      } finally {
        setLoading(false);
      }
    };

    void loadShop();
  }, [shopId]);

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <Header />
      <main style={{ flex: 1, maxWidth: 1280, width: "100%", margin: "0 auto", padding: "24px 16px 96px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginBottom: 24 }}>
          <div>
            <p style={{ margin: 0, fontSize: 12, letterSpacing: "0.18em", textTransform: "uppercase", color: "#ef4444" }}>
              Shop profile
            </p>
            <h1 style={{ margin: "8px 0 6px", fontSize: 32, color: "#111827" }}>{shop?.name || "Shop"}</h1>
            <p style={{ margin: 0, color: "#6b7280", maxWidth: 680, lineHeight: 1.7 }}>
              {shop?.description || "Thong tin shop va san pham dang ban."}
            </p>
          </div>

          <button
            onClick={() =>
              shop &&
              openChat({
                participantId: shop.ownerId,
                title: shop.name,
                avatar: shop.avatar,
              })
            }
            style={{
              alignSelf: "start",
              padding: "14px 18px",
              borderRadius: 999,
              border: "none",
              background: "#111827",
              color: "#fff",
              fontWeight: 700,
            }}
          >
            Chat voi shop
          </button>
        </div>

        {error ? <div style={{ padding: 16, borderRadius: 12, background: "#fee2e2", color: "#991b1b" }}>{error}</div> : null}

        {loading ? (
          <div style={{ padding: 24, color: "#6b7280" }}>Dang tai shop...</div>
        ) : (
          <>
            <section
              style={{
                display: "grid",
                gridTemplateColumns: "1.1fr 0.9fr",
                gap: 16,
                marginBottom: 24,
              }}
            >
              <div
                style={{
                  padding: 24,
                  borderRadius: 24,
                  background: "linear-gradient(135deg, #fff, #fff7ed)",
                  border: "1px solid #fde68a",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <div
                    style={{
                      width: 88,
                      height: 88,
                      borderRadius: 24,
                      background: "#f3f4f6",
                      overflow: "hidden",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 32,
                      fontWeight: 700,
                      color: "#6b7280",
                    }}
                  >
                    {shop?.avatar ? <img src={shop.avatar} alt={shop.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : shop?.name?.charAt(0) ?? "S"}
                  </div>
                  <div>
                    <div style={{ fontSize: 14, color: "#6b7280" }}>Chu shop</div>
                    <div style={{ fontSize: 18, fontWeight: 700 }}>{shop?.ownerId || "--"}</div>
                    <div style={{ marginTop: 6, color: "#6b7280" }}>Trang thai: {shop?.status || "--"}</div>
                    <div style={{ marginTop: 10, fontWeight: 700, color: "#111827" }}>
                      {formatRating(shop?.ratingAverage)}/5 · {shop?.ratingCount || 0} đánh giá shop
                    </div>
                  </div>
                </div>
              </div>

              
            </section>

            <section>
              <h2 style={{ margin: "0 0 14px", fontSize: 18, color: "#111827" }}>San pham cua shop</h2>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                  gap: 14,
                }}
              >
                {products.map((product) => (
                  <button
                    key={product.productId}
                    onClick={() => navigate(`/product/${product.productId}`)}
                    style={{
                      border: "1px solid #e5e7eb",
                      borderRadius: 18,
                      overflow: "hidden",
                      textAlign: "left",
                      background: "#fff",
                    }}
                  >
                    <div style={{ height: 180, backgroundImage: `url(${product.imageUrl})`, backgroundSize: "cover", backgroundPosition: "center" }} />
                    <div style={{ padding: 14, display: "grid", gap: 8 }}>
                      <strong style={{ color: "#111827" }}>{product.productName}</strong>
                      <div style={{ fontWeight: 700, color: "#b45309" }}>
                        {formatPrice(product.priceFrom)}
                      </div>
                      <div style={{ fontSize: 12, color: "#6b7280" }}>
                        {formatRating(product.ratingAverage)}/5 · {product.ratingCount || 0} đánh giá
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
};
