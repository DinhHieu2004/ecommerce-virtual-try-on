import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Header } from "../../features/header/Header";
import { useChat } from "../../features/chat";
import { fetchShopDetail, fetchShopProducts } from "../../features/shop/api";
import { checkIsFollowing, followUser, unfollowUser } from "../../features/shop/followApi";
import type { ShopDetail } from "../../features/shop/types";
import type { Product } from "../../features/flash-sale/types";
import { 
  Store, 
  MessageSquare, 
  UserPlus, 
  UserCheck, 
  Star, 
  ShoppingBag, 
  ShieldCheck, 
  Info 
} from "lucide-react";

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
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  useEffect(() => {
    const loadShop = async () => {
      if (!shopId) {
        setError("Không tìm thấy thông tin Shop ID.");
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

        if (shopDetail.ownerId) {
          const following = await checkIsFollowing(shopDetail.ownerId);
          setIsFollowing(following);
        }
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Không thể tải thông tin shop.");
      } finally {
        setLoading(false);
      }
    };

    void loadShop();
  }, [shopId]);

  const handleFollowToggle = async () => {
    if (!shop?.ownerId || followLoading) return;

    try {
      setFollowLoading(true);
      if (isFollowing) {
        await unfollowUser(shop.ownerId);
        setIsFollowing(false);
      } else {
        await followUser(shop.ownerId);
        setIsFollowing(true);
      }
    } catch (err) {
      console.error("Follow error:", err);
    } finally {
      setFollowLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", backgroundColor: "#f9fafb" }}>
      <Header />
      
      <main style={{ flex: 1, maxWidth: 1280, width: "100%", margin: "0 auto", padding: "0 16px 96px" }}>
        {/* Modern Shop Banner Background */}
        <div 
          style={{ 
            height: 180, 
            background: "linear-gradient(135deg, #1f2937 0%, #111827 100%)", 
            borderRadius: "0 0 24px 24px",
            position: "relative",
            display: "flex",
            alignItems: "flex-end",
            padding: "0 32px",
            marginBottom: 80
          }}
        >
          {/* Floating Shop Card Overlapping Banner */}
          <div 
            style={{
              position: "absolute",
              bottom: -60,
              left: 32,
              right: 32,
              backgroundColor: "#ffffff",
              borderRadius: 20,
              padding: 24,
              boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.05)",
              border: "1px solid #f3f4f6",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 20
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              {/* Premium Shop Avatar */}
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 20,
                  backgroundColor: "#f3f4f6",
                  border: "4px solid #ffffff",
                  boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                  overflow: "hidden",
                  display: "grid",
                  placeItems: "center",
                  fontSize: 36,
                  fontWeight: 800,
                  color: "#9ca3af",
                  flexShrink: 0
                }}
              >
                {shop?.avatar ? (
                  <img src={shop.avatar} alt={shop.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  shop?.name?.charAt(0) ?? <Store size={36} />
                )}
              </div>

              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: "#111827" }}>
                    {shop?.name || "Cửa hàng"}
                  </h1>
                  <span 
                    style={{ 
                      display: "inline-flex", 
                      alignItems: "center", 
                      gap: 4, 
                      backgroundColor: "#eff6ff", 
                      color: "#1d4ed8", 
                      fontSize: 12, 
                      fontWeight: 600, 
                      padding: "2px 8px", 
                      borderRadius: 999 
                    }}
                  >
                    <ShieldCheck size={14} /> Đối tác uy tín
                  </span>
                </div>
                
                <p style={{ margin: "6px 0 0", color: "#4b5563", fontSize: 14, maxWidth: 600, lineHeight: 1.5 }}>
                  {shop?.description || "Chào mừng bạn đến với cửa hàng của chúng tôi! Nơi mua sắm thông minh và uy tín."}
                </p>
              </div>
            </div>

            {/* Premium Action Buttons */}
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <button
                onClick={handleFollowToggle}
                disabled={followLoading}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "12px 24px",
                  borderRadius: 12,
                  border: "1px solid #e5e7eb",
                  background: isFollowing ? "#f3f4f6" : "#ef4444",
                  color: isFollowing ? "#374151" : "#ffffff",
                  fontSize: 15,
                  fontWeight: 700,
                  cursor: followLoading ? "not-allowed" : "pointer",
                  transition: "all 0.2s ease",
                  boxShadow: isFollowing ? "none" : "0 4px 12px rgba(239, 68, 68, 0.2)"
                }}
              >
                {isFollowing ? <UserCheck size={18} /> : <UserPlus size={18} />}
                {isFollowing ? "Đang theo dõi" : "Theo dõi Shop"}
              </button>
              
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
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "12px 20px",
                  borderRadius: 12,
                  border: "none",
                  background: "#111827",
                  color: "#ffffff",
                  fontSize: 15,
                  fontWeight: 700,
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  boxShadow: "0 4px 12px rgba(17, 24, 39, 0.15)"
                }}
              >
                <MessageSquare size={18} />
                <span>Chat với Shop</span>
              </button>
            </div>
          </div>
        </div>

        {error ? (
          <div style={{ padding: 16, borderRadius: 12, background: "#fee2e2", color: "#991b1b", marginBottom: 24, display: "flex", alignItems: "center", gap: 8 }}>
            <Info size={18} />
            <strong>{error}</strong>
          </div>
        ) : null}

        {loading ? (
          <div style={{ textAlign: "center", padding: "64px 0", color: "#6b7280", fontSize: 16 }}>
            <div style={{ marginBottom: 12, fontWeight: 500 }}>Đang tải thông tin cửa hàng...</div>
          </div>
        ) : (
          <>
            {/* Stats Dashboard Row */}
            <div 
              style={{ 
                display: "grid", 
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", 
                gap: 16, 
                marginBottom: 40 
              }}
            >
              <div style={{ backgroundColor: "#ffffff", borderRadius: 16, padding: 20, border: "1px solid #f3f4f6", display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: "#fef08a", color: "#a16207", display: "grid", placeItems: "center" }}>
                  <Star size={24} fill="#a16207" />
                </div>
                <div>
                  <div style={{ fontSize: 13, color: "#6b7280", fontWeight: 500 }}>Đánh giá cửa hàng</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: "#111827", marginTop: 2 }}>
                    {formatRating(shop?.ratingAverage)} <span style={{ fontSize: 14, fontWeight: 500, color: "#6b7280" }}>/ 5.0 ({shop?.ratingCount || 0} lượt)</span>
                  </div>
                </div>
              </div>

              <div style={{ backgroundColor: "#ffffff", borderRadius: 16, padding: 20, border: "1px solid #f3f4f6", display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: "#dbeafe", color: "#1e40af", display: "grid", placeItems: "center" }}>
                  <ShoppingBag size={24} />
                </div>
                <div>
                  <div style={{ fontSize: 13, color: "#6b7280", fontWeight: 500 }}>Tổng sản phẩm</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: "#111827", marginTop: 2 }}>
                    {products.length} <span style={{ fontSize: 14, fontWeight: 500, color: "#6b7280" }}>mặt hàng dang bán</span>
                  </div>
                </div>
              </div>

              <div style={{ backgroundColor: "#ffffff", borderRadius: 16, padding: 20, border: "1px solid #f3f4f6", display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: "#dcfce7", color: "#166534", display: "grid", placeItems: "center" }}>
                  <Store size={24} />
                </div>
                <div>
                  <div style={{ fontSize: 13, color: "#6b7280", fontWeight: 500 }}>Trạng thái hoạt động</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: "#166534", marginTop: 4, display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#22c55e", display: "inline-block" }}></span>
                    {shop?.status === "ACTIVE" ? "Đang hoạt động" : shop?.status || "Trực tuyến"}
                  </div>
                </div>
              </div>
            </div>

            {/* Products Grid Section */}
            <section>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, borderBottom: "2px solid #f3f4f6", paddingBottom: 12 }}>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#111827", display: "flex", alignItems: "center", gap: 8 }}>
                  <ShoppingBag size={20} style={{ color: "#ef4444" }} />
                  <span>Sản phẩm nổi bật ({products.length})</span>
                </h2>
              </div>

              {products.length === 0 ? (
                <div style={{ textAlign: "center", padding: "48px 0", color: "#9ca3af", backgroundColor: "#ffffff", borderRadius: 16, border: "1px solid #f3f4f6" }}>
                  <ShoppingBag size={40} style={{ margin: "0 auto 12px", opacity: 0.4 }} />
                  <p style={{ margin: 0, fontSize: 15 }}>Hiện tại chưa có sản phẩm nào được đăng bán.</p>
                </div>
              ) : (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                    gap: 20,
                  }}
                >
                  {products.map((product) => (
                    <div
                      key={product.productId}
                      onClick={() => navigate(`/product/${product.productId}`)}
                      style={{
                        border: "1px solid #f3f4f6",
                        borderRadius: 16,
                        overflow: "hidden",
                        backgroundColor: "#ffffff",
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        transition: "transform 0.2s ease, box-shadow 0.2s ease",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.02)"
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = "translateY(-4px)";
                        e.currentTarget.style.boxShadow = "0 12px 20px -8px rgba(0, 0, 0, 0.08)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = "translateY(0)";
                        e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.02)";
                      }}
                    >
                      {/* Product Thumbnail */}
                      <div 
                        style={{ 
                          height: 200, 
                          backgroundImage: `url(${product.imageUrl})`, 
                          backgroundSize: "cover", 
                          backgroundPosition: "center",
                          backgroundColor: "#f9fafb"
                        }} 
                      />

                      {/* Product Details Container */}
                      <div style={{ padding: 16, display: "flex", flexDirection: "column", flex: 1, gap: 10 }}>
                        <h3 
                          style={{ 
                            margin: 0, 
                            fontSize: 15, 
                            fontWeight: 600, 
                            color: "#111827",
                            lineHeight: 1.4,
                            height: 42,
                            overflow: "hidden",
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical"
                          }}
                        >
                          {product.productName}
                        </h3>

                        <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
                          {/* Price Tag */}
                          <div style={{ fontSize: 18, fontWeight: 700, color: "#ef4444" }}>
                            {formatPrice(product.priceFrom)}
                          </div>

                          {/* Ratings info */}
                          <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: "#4b5563" }}>
                            <div style={{ display: "flex", alignItems: "center", color: "#eab308", gap: 1 }}>
                              <Star size={14} fill="#eab308" />
                              <span style={{ fontWeight: 600, fontSize: 13, marginLeft: 1 }}>
                                {formatRating(product.ratingAverage)}
                              </span>
                            </div>
                            <span style={{ color: "#d1d5db" }}>•</span>
                            <span>{product.ratingCount || 0} đánh giá</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
};
