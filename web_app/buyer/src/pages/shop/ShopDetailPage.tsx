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
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", backgroundColor: "var(--bg)" }}>
      <Header />
      
      <main style={{ flex: 1, maxWidth: 1280, width: "100%", margin: "0 auto", padding: "0 16px 96px" }}>
        {/* Modern Shop Banner Background */}
        <div 
          style={{ 
            height: 180, 
            background: "var(--primary)", 
            borderRadius: "0 0 6px 6px",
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
              backgroundColor: "var(--surface)",
              borderRadius: 6,
              padding: 24,
              boxShadow: "var(--shadow-sm)",
              border: "1px solid var(--border)",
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
                  borderRadius: 6,
                  backgroundColor: "var(--surface-2)",
                  border: "4px solid var(--surface)",
                  boxShadow: "var(--shadow-sm)",
                  overflow: "hidden",
                  display: "grid",
                  placeItems: "center",
                  fontSize: 36,
                  fontWeight: 800,
                  color: "var(--text-soft)",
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
                  <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: "var(--text)" }}>
                    {shop?.name || "Cửa hàng"}
                  </h1>
                  <span 
                    style={{ 
                      display: "inline-flex", 
                      alignItems: "center", 
                      gap: 4, 
                      backgroundColor: "var(--accent-soft)", 
                      color: "var(--accent)", 
                      fontSize: 12, 
                      fontWeight: 600, 
                      padding: "2px 8px", 
                      borderRadius: 2 
                    }}
                  >
                    <ShieldCheck size={14} /> Đối tác uy tín
                  </span>
                </div>
                
                <p style={{ margin: "6px 0 0", color: "var(--text-muted)", fontSize: 14, maxWidth: 600, lineHeight: 1.5 }}>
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
                  borderRadius: 4,
                  border: "1px solid var(--border)",
                  background: isFollowing ? "var(--surface-2)" : "var(--primary)",
                  color: isFollowing ? "var(--text-muted)" : "#fff",
                  fontSize: 15,
                  fontWeight: 700,
                  cursor: followLoading ? "not-allowed" : "pointer",
                  transition: "all 0.2s ease",
                  boxShadow: isFollowing ? "none" : "var(--shadow-sm)"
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
                  borderRadius: 4,
                  border: "none",
                  background: "var(--primary)",
                  color: "#fff",
                  fontSize: 15,
                  fontWeight: 700,
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  boxShadow: "var(--shadow-sm)"
                }}
              >
                <MessageSquare size={18} />
                <span>Chat với Shop</span>
              </button>
            </div>
          </div>
        </div>

        {error ? (
          <div style={{ padding: 16, borderRadius: 4, background: "#fef2f2", color: "var(--danger)", marginBottom: 24, display: "flex", alignItems: "center", gap: 8 }}>
            <Info size={18} />
            <strong>{error}</strong>
          </div>
        ) : null}

        {loading ? (
          <div style={{ textAlign: "center", padding: "64px 0", color: "var(--text-muted)", fontSize: 16 }}>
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
              <div style={{ backgroundColor: "var(--surface)", borderRadius: 6, padding: 20, border: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ width: 48, height: 48, borderRadius: 4, backgroundColor: "var(--accent-soft)", color: "var(--accent)", display: "grid", placeItems: "center" }}>
                  <Star size={24} fill="var(--border-strong)" />
                </div>
                <div>
                  <div style={{ fontSize: 13, color: "var(--text-muted)", fontWeight: 500 }}>Đánh giá cửa hàng</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: "var(--text)", marginTop: 2 }}>
                    {formatRating(shop?.ratingAverage)} <span style={{ fontSize: 14, fontWeight: 500, color: "var(--text-muted)" }}>/ 5.0 ({shop?.ratingCount || 0} lượt)</span>
                  </div>
                </div>
              </div>

              <div style={{ backgroundColor: "var(--surface)", borderRadius: 6, padding: 20, border: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ width: 48, height: 48, borderRadius: 4, backgroundColor: "var(--surface-2)", color: "var(--accent)", display: "grid", placeItems: "center" }}>
                  <ShoppingBag size={24} />
                </div>
                <div>
                  <div style={{ fontSize: 13, color: "var(--text-muted)", fontWeight: 500 }}>Tổng sản phẩm</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: "var(--text)", marginTop: 2 }}>
                    {products.length} <span style={{ fontSize: 14, fontWeight: 500, color: "var(--text-muted)" }}>mặt hàng dang bán</span>
                  </div>
                </div>
              </div>

              <div style={{ backgroundColor: "var(--surface)", borderRadius: 6, padding: 20, border: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ width: 48, height: 48, borderRadius: 4, backgroundColor: "#f0fdf4", color: "var(--success, #166534)", display: "grid", placeItems: "center" }}>
                  <Store size={24} />
                </div>
                <div>
                  <div style={{ fontSize: 13, color: "var(--text-muted)", fontWeight: 500 }}>Trạng thái hoạt động</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: "var(--success, #166534)", marginTop: 4, display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "var(--success, #166534)", display: "inline-block" }}></span>
                    {shop?.status === "ACTIVE" ? "Đang hoạt động" : shop?.status || "Trực tuyến"}
                  </div>
                </div>
              </div>
            </div>

            {/* Products Grid Section */}
            <section>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, borderBottom: "1px solid var(--border)", paddingBottom: 12 }}>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "var(--text)", display: "flex", alignItems: "center", gap: 8 }}>
                  <ShoppingBag size={20} style={{ color: "var(--accent)" }} />
                  <span>Sản phẩm nổi bật ({products.length})</span>
                </h2>
              </div>

              {products.length === 0 ? (
                <div style={{ textAlign: "center", padding: "48px 0", color: "var(--text-soft)", backgroundColor: "var(--surface)", borderRadius: 6, border: "1px solid var(--border)" }}>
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
                        border: "1px solid var(--border)",
                        borderRadius: 6,
                        overflow: "hidden",
                        backgroundColor: "var(--surface)",
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        transition: "transform 0.2s ease, box-shadow 0.2s ease",
                        boxShadow: "var(--shadow-sm)"
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = "translateY(-1px)";
                        e.currentTarget.style.boxShadow = "var(--shadow-md)";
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
                          backgroundColor: "var(--bg)"
                        }} 
                      />

                      {/* Product Details Container */}
                      <div style={{ padding: 16, display: "flex", flexDirection: "column", flex: 1, gap: 10 }}>
                        <h3 
                          style={{ 
                            margin: 0, 
                            fontSize: 15, 
                            fontWeight: 600, 
                            color: "var(--text)",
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
                          <div style={{ fontSize: 18, fontWeight: 700, color: "var(--accent)" }}>
                            {formatPrice(product.priceFrom)}
                          </div>

                          {/* Ratings info */}
                          <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
                            <div style={{ display: "flex", alignItems: "center", color: "var(--border-strong)", gap: 1 }}>
                              <Star size={14} fill="var(--border-strong)" />
                              <span style={{ fontWeight: 600, fontSize: 13, marginLeft: 1 }}>
                                {formatRating(product.ratingAverage)}
                              </span>
                            </div>
                            <span style={{ color: "var(--border)" }}>•</span>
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
