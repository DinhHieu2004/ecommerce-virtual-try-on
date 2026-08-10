import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Header } from "../../features/header/Header";
import { CategoryList } from "../../features/category/CategoryList";
import { FlashSale } from "../../features/flash-sale/FlashSale";
import { ProductGrid } from "../../features/product/ProductGrid";
import { FollowedProducts } from "../../features/product/FollowedProducts";
import { HomeBannerCarousel } from "../../features/notifications/HomeBannerCarousel";
import { getActiveHomeContent, type HomeContentBlockResponse } from "../../features/notifications/api";
import { getHomeCollections, type MarketingCollection } from "../../features/marketing/api";
import { fetchFeaturedShops } from "../../features/shop/api";
import type { ShopDetail } from "../../features/shop/types";
import { CONFIG } from "../../configurations/configuration";
import { Mail, Instagram, Facebook, Twitter, ShieldCheck, Truck, RefreshCw, Store, Star, ArrowRight } from "lucide-react";

const fallbackShops: ShopDetail[] = [
  {
    shopId: "fallback-linen-house",
    ownerId: "",
    name: "Linen House",
    description: "Everyday linen, cotton basics, and warm neutral pieces for slow living.",
    avatar: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=400&auto=format&fit=cover",
    ratingAverage: 4.8,
    ratingCount: 128,
    status: "ACTIVE",
  },
  {
    shopId: "fallback-leather-atelier",
    ownerId: "",
    name: "Leather Atelier",
    description: "Small-batch bags and accessories focused on durable materials and clean forms.",
    avatar: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?q=80&w=400&auto=format&fit=cover",
    ratingAverage: 4.7,
    ratingCount: 94,
    status: "ACTIVE",
  },
  {
    shopId: "fallback-modern-objects",
    ownerId: "",
    name: "Modern Objects",
    description: "Curated accessories, scarves, and quiet finishing pieces for daily outfits.",
    avatar: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=400&auto=format&fit=cover",
    ratingAverage: 4.6,
    ratingCount: 76,
    status: "ACTIVE",
  },
];

function resolveMediaUrl(url?: string | null) {
  if (!url) return "";
  if (/^(https?:)?\/\//i.test(url) || url.startsWith("data:") || url.startsWith("/")) {
    return url;
  }

  return `${CONFIG.API_GATEWAY.replace(/\/api\/v1\/?$/, "")}/${url.replace(/^\/+/, "")}`;
}

export const HomePage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [featuredShops, setFeaturedShops] = useState<ShopDetail[]>(fallbackShops);
  const [homeContent, setHomeContent] = useState<Record<string, HomeContentBlockResponse>>({});
  const [homeCollections, setHomeCollections] = useState<MarketingCollection[]>([]);

  const collections = [
    {
      key: "collection-1",
      title: homeCollections[0]?.title || "Cozy Knits & Cashmere",
      description: homeCollections[0]?.description || homeCollections[0]?.subtitle || "Soft knits, cardigans, and breathable textures for cooler days.",
      imageUrl: homeCollections[0]?.imageUrl || "https://images.unsplash.com/photo-1574169208507-84376144848b?q=80&w=600&auto=format&fit=cover",
      link: homeCollections[0]?.targetUrl || (homeCollections[0]?.collectionId ? `/search?collection=${homeCollections[0].collectionId}` : "/search?keyword=knit"),
    },
    {
      key: "collection-2",
      title: homeCollections[1]?.title || "Artisanal Leather Goods",
      description: homeCollections[1]?.description || homeCollections[1]?.subtitle || "Structured bags, wallets, and daily carry pieces from trusted shops.",
      imageUrl: homeCollections[1]?.imageUrl || "https://images.unsplash.com/photo-1547949003-9792a18a2601?q=80&w=600&auto=format&fit=cover",
      link: homeCollections[1]?.targetUrl || (homeCollections[1]?.collectionId ? `/search?collection=${homeCollections[1].collectionId}` : "/search?keyword=leather"),
    },
    {
      key: "collection-3",
      title: homeCollections[2]?.title || "Curated Accessories",
      description: homeCollections[2]?.description || homeCollections[2]?.subtitle || "Scarves, jewelry, belts, and quiet accents that complete a look.",
      imageUrl: homeCollections[2]?.imageUrl || "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?q=80&w=600&auto=format&fit=cover",
      link: homeCollections[2]?.targetUrl || (homeCollections[2]?.collectionId ? `/search?collection=${homeCollections[2].collectionId}` : "/search?keyword=accessory"),
    },
  ];
  const storyContent = homeContent.story;
  const philosophyContent = homeContent.philosophy;

  useEffect(() => {
    const loadFeaturedShops = async () => {
      try {
        const data = await fetchFeaturedShops(6);
        const activeShops = data.filter((shop) => shop.status === "ACTIVE");
        setFeaturedShops(activeShops.length > 0 ? activeShops : fallbackShops);
      } catch {
        setFeaturedShops(fallbackShops);
      }
    };

    void loadFeaturedShops();
  }, []);

  useEffect(() => {
    const loadHomeCollections = async () => {
      try {
        setHomeCollections(await getHomeCollections());
      } catch {
        setHomeCollections([]);
      }
    };

    void loadHomeCollections();
  }, []);

  useEffect(() => {
    const loadHomeContent = async () => {
      try {
        const data = await getActiveHomeContent();
        setHomeContent(Object.fromEntries(data.map((item) => [item.blockKey, item])));
      } catch {
        setHomeContent({});
      }
    };

    void loadHomeContent();
  }, []);

  const openShop = (shop: ShopDetail) => {
    if (shop.shopId.startsWith("fallback-")) {
      navigate("/search");
      return;
    }

    navigate(`/shop/${shop.shopId}`);
  };

  return (
    <div className="flex flex-col min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Header />

      <section className="w-full max-w-[1280px] mx-auto px-4 md:px-8 pt-4">
        <HomeBannerCarousel />
      </section>

      <section className="relative w-full max-w-[1280px] mx-auto px-4 md:px-8 pt-4 pb-6 sm:pb-8">
        <div className="flex flex-col md:flex-row items-stretch bg-[var(--surface-2)] rounded-[6px] overflow-hidden border border-[var(--border)] shadow-sm">
          <div className="w-full md:w-[60%] relative aspect-[3/2] md:aspect-auto min-h-[300px] sm:min-h-[400px] md:min-h-[480px]">
            <img src="/cozy_boutique_hero.jpg" alt="Atelier Lifestyle Campaign" className="absolute inset-0 w-full h-full object-cover select-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[var(--surface-2)]/10" />
          </div>

          <div className="w-full md:w-[40%] p-8 sm:p-12 md:p-14 flex flex-col justify-center items-start text-left bg-[var(--surface-2)]">
            <span className="text-[10px] uppercase font-sans tracking-[0.25em] text-[var(--accent)] font-semibold mb-3">
              {t("home.hero.eyebrow")}
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-[var(--text)] leading-[1.1] mb-5 tracking-tight">
              {t("home.hero.title")}
            </h1>
            <p className="text-sm font-sans text-[var(--text-muted)] leading-relaxed mb-8 max-w-sm">
              {t("home.hero.copy")}
            </p>
            <button
              onClick={() => navigate("/search")}
              className="px-6 py-3 bg-[var(--primary)] text-[var(--bg)] text-xs font-semibold uppercase tracking-wider rounded-[4px] hover:bg-[var(--primary-hover)] transition-all duration-200 active:scale-97 shadow-sm cursor-pointer"
            >
              {t("home.hero.cta")}
            </button>
          </div>
        </div>
      </section>

      <section className="w-full max-w-[1280px] mx-auto px-4 md:px-8 py-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-[var(--surface)] border border-[var(--border)]/70 p-4 rounded-[6px]">
          <div className="flex items-center gap-3 p-2">
            <Truck size={20} className="text-[var(--accent)] flex-shrink-0" />
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text)]">{t("home.services.shippingTitle")}</h4>
              <p className="text-[11px] text-[var(--text-muted)]">{t("home.services.shippingCopy")}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-2 border-t md:border-t-0 md:border-x border-[var(--border)]/60">
            <RefreshCw size={19} className="text-[var(--accent)] flex-shrink-0" />
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text)]">{t("home.services.returnsTitle")}</h4>
              <p className="text-[11px] text-[var(--text-muted)]">{t("home.services.returnsCopy")}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-2 border-t md:border-t-0">
            <ShieldCheck size={20} className="text-[var(--accent)] flex-shrink-0" />
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text)]">{t("home.services.qualityTitle")}</h4>
              <p className="text-[11px] text-[var(--text-muted)]">{t("home.services.qualityCopy")}</p>
            </div>
          </div>
        </div>
      </section>

      <main className="w-full max-w-[1280px] mx-auto px-4 md:px-8 py-4 space-y-8 sm:space-y-12">
        <CategoryList />
        <FlashSale />

        <section id="collections" className="scroll-mt-24 py-2">
          <h2 className="text-xl font-serif font-semibold text-[var(--text)] mb-5 tracking-tight border-b border-[var(--border)] pb-2 flex justify-between items-baseline">
            <span>{t("home.collectionsTitle")}</span>
            <span className="text-[10px] uppercase font-sans tracking-widest text-[var(--text-muted)] font-medium">{t("home.collectionsMeta")}</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {collections.map((collection) => (
              <div
                key={collection.key}
                className="group relative h-[280px] rounded-[6px] overflow-hidden border border-[var(--border)] shadow-sm cursor-pointer"
                onClick={() => navigate(collection.link)}
              >
                <img src={resolveMediaUrl(collection.imageUrl)} alt={collection.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-[var(--primary)] via-[var(--primary)]/30 to-transparent flex flex-col justify-end p-6" />
                <div className="absolute bottom-6 left-6 right-6 text-white flex flex-col items-start">
                  <h3 className="text-lg font-serif font-bold mb-1 tracking-wide">{collection.title}</h3>
                  <p className="text-xs text-white/80 line-clamp-2 leading-relaxed mb-3">{collection.description}</p>
                  <span className="text-[10px] uppercase font-semibold tracking-wider border-b border-white pb-0.5 group-hover:text-[var(--accent-rose)] group-hover:border-[var(--accent-rose)] transition-colors">
                    {t("home.collectionCta")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="featured-shops" className="scroll-mt-24 py-2">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-5 border-b border-[var(--border)] pb-2">
            <div>
              <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--accent)] font-bold">{t("home.featuredShopsMeta")}</span>
              <h2 className="text-xl font-serif font-semibold text-[var(--text)] tracking-tight mt-1">{t("home.featuredShopsTitle")}</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate("/search")}
              className="inline-flex items-center gap-2 text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)] hover:text-[var(--primary)] transition-colors"
            >
              Xem tat ca <ArrowRight size={13} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredShops.map((shop) => (
              <button
                key={shop.shopId}
                type="button"
                onClick={() => openShop(shop)}
                className="group grid grid-cols-[78px_minmax(0,1fr)] gap-4 p-4 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] text-left shadow-sm hover:border-[var(--border-strong)] hover:shadow-md transition-all"
              >
                <div className="h-[78px] w-[78px] rounded-[6px] overflow-hidden bg-[var(--surface-2)] flex items-center justify-center text-[var(--text-soft)]">
                  {shop.avatar ? (
                    <img src={resolveMediaUrl(shop.avatar)} alt={shop.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  ) : (
                    <Store size={24} />
                  )}
                </div>
                <div className="min-w-0">
                  <span className="text-[9px] uppercase tracking-widest text-[var(--accent)] font-bold">{t("search.shop")}</span>
                  <h3 className="mt-1 text-base font-serif font-bold text-[var(--text)] truncate">{shop.name}</h3>
                  <p className="mt-1 text-xs text-[var(--text-muted)] leading-relaxed line-clamp-2">
                    {shop.description || "Cua hang dang cap nhat cau chuyen va san pham noi bat."}
                  </p>
                  <div className="mt-3 flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                    <Star size={13} className="text-[var(--accent)] fill-[var(--accent)]" />
                    <span>{Number(shop.ratingAverage || 0).toFixed(1)} / 5</span>
                    <span>·</span>
                    <span>{shop.ratingCount || 0} danh gia</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        <div className="space-y-6">
          <FollowedProducts />
          <ProductGrid onProductClick={(id) => navigate(`/product/${id}`)} />
        </div>

        <section id="story" className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-[0.92fr_1.08fr] gap-4 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 shadow-sm">
          <div className="relative min-h-[320px] overflow-hidden rounded-[6px]">
            <img src={resolveMediaUrl(storyContent?.imageUrl) || "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?q=80&w=900&auto=format&fit=cover"} alt="Atelier story" className="absolute inset-0 h-full w-full object-cover" />
          </div>
          <div className="flex flex-col justify-center p-2 sm:p-5">
            <span className="text-[10px] uppercase tracking-[0.28em] text-[var(--accent)] font-bold mb-3">{t("header.story")}</span>
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold leading-tight text-[var(--text)] mb-4">
              {storyContent?.title || "Môt không gian mua sắm được xây dựng từ những lựa chọn có chủ đích."}
            </h2>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed mb-4">
              {storyContent?.body ||
                "ATELIER kết nối người mua với các seller có phong cách riêng: từ chất liệu tự nhiên, túi da thủ công, phụ kiện tối giản đến những món đồ hàng ngày có độ bền và tính thẩm mỹ cao."}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                ["01", "Seller có danh tính rõ ràng"],
                ["02", "Sản phẩm có hình ảnh và mô tả để kiểm tra"],
                ["03", "Đơn hàng, hoàn tiền và khiếu nại được theo dõi tập trung"],
              ].map(([index, copy]) => (
                <div key={index} className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] p-3">
                  <strong className="block text-[var(--accent)] text-sm">{index}</strong>
                  <span className="mt-1 block text-xs leading-relaxed text-[var(--text-muted)]">{copy}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="philosophy" className="scroll-mt-24 relative rounded-[6px] overflow-hidden h-[300px] sm:h-[380px] border border-[var(--border)] shadow-sm flex items-center justify-center">
          <img src={resolveMediaUrl(philosophyContent?.imageUrl) || "/lifestyle_banner.jpg"} alt="Boutique Atmosphere" className="absolute inset-0 w-full h-full object-cover select-none" />
          <div className="absolute inset-0 bg-[var(--primary)]/45" />
          <div className="relative z-10 px-6 max-w-xl text-center text-white">
            <span className="text-[10px] uppercase tracking-[0.3em] text-[var(--accent-rose)] font-bold mb-3 block">
              {t("home.philosophyEyebrow")}
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif font-semibold leading-tight mb-4 text-white">
              {philosophyContent?.title || t("home.philosophyTitle")}
            </h2>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed font-sans max-w-md mx-auto mb-6">
              {philosophyContent?.body || t("home.philosophyCopy")}
            </p>
            <button onClick={() => navigate(philosophyContent?.targetUrl || "/search")} className="px-5 py-2.5 bg-white text-[var(--primary)] text-[10px] font-bold uppercase tracking-wider rounded-[4px] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer">
              {t("home.philosophyCta")}
            </button>
          </div>
        </section>
      </main>

      <footer className="w-full bg-[var(--primary)] text-[#FAF7F2] mt-16 border-t border-[var(--primary-hover)]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-12 md:py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12 mb-12">
            <div className="flex flex-col items-start gap-4">
              <h3 className="text-xl font-serif font-bold tracking-wider text-[#FAF7F2]">ATELIER</h3>
              <p className="text-xs text-[#FAF7F2]/70 leading-relaxed max-w-xs">{t("home.footer.brandCopy")}</p>
              <div className="flex items-center gap-3.5 mt-2">
                <a href="#" className="hover:text-[var(--accent-rose)] transition-colors" aria-label="Facebook"><Facebook size={16} /></a>
                <a href="#" className="hover:text-[var(--accent-rose)] transition-colors" aria-label="Instagram"><Instagram size={16} /></a>
                <a href="#" className="hover:text-[var(--accent-rose)] transition-colors" aria-label="Twitter"><Twitter size={16} /></a>
              </div>
            </div>

            <div className="flex flex-col items-start gap-3">
              <h4 className="text-xs uppercase font-bold tracking-widest text-[var(--accent-rose)]">{t("home.footer.customerService")}</h4>
              <ul className="text-xs text-[#FAF7F2]/75 space-y-2 flex flex-col items-start">
                <li><a href="#" className="hover:text-white transition-colors">{t("home.footer.contactSupport")}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t("home.footer.shippingReturns")}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t("home.footer.sizeGuide")}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{t("home.footer.faqs")}</a></li>
              </ul>
            </div>

            <div className="flex flex-col items-start gap-3">
              <h4 className="text-xs uppercase font-bold tracking-widest text-[var(--accent-rose)]">{t("home.footer.shopCategories")}</h4>
              <ul className="text-xs text-[#FAF7F2]/75 space-y-2 flex flex-col items-start">
                <li><button onClick={() => navigate("/search?keyword=knit")} className="hover:text-white transition-colors cursor-pointer text-left">{t("home.footer.linenKnitwear")}</button></li>
                <li><button onClick={() => navigate("/search?keyword=leather")} className="hover:text-white transition-colors cursor-pointer text-left">{t("home.footer.leatherHandbags")}</button></li>
                <li><button onClick={() => navigate("/search?keyword=jewelry")} className="hover:text-white transition-colors cursor-pointer text-left">{t("home.footer.minimalistJewelry")}</button></li>
                <li><button onClick={() => navigate("/search?keyword=accessory")} className="hover:text-white transition-colors cursor-pointer text-left">{t("home.footer.scarvesHats")}</button></li>
              </ul>
            </div>

            <div className="flex flex-col items-start gap-3">
              <h4 className="text-xs uppercase font-bold tracking-widest text-[var(--accent-rose)]">{t("home.footer.newsletter")}</h4>
              <p className="text-xs text-[#FAF7F2]/70 leading-relaxed">{t("home.footer.newsletterCopy")}</p>
              <form onSubmit={(e) => { e.preventDefault(); alert(t("home.footer.newsletterSuccess")); }} className="w-full flex items-stretch mt-1 border border-[#FAF7F2]/20 rounded-[4px] overflow-hidden focus-within:border-[var(--accent-rose)] transition-colors">
                <input type="email" placeholder={t("home.footer.emailPlaceholder")} required className="bg-transparent text-xs text-white placeholder-white/40 px-3 py-2 outline-none flex-1" />
                <button type="submit" className="bg-[var(--accent)] hover:bg-[var(--accent-rose)] hover:text-[var(--primary)] text-white px-3.5 flex items-center justify-center transition-colors cursor-pointer" aria-label={t("common.submit")}>
                  <Mail size={14} />
                </button>
              </form>
            </div>
          </div>

          <div className="border-t border-[#FAF7F2]/10 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#FAF7F2]/50 font-medium">
            <p>{t("home.footer.copyright")}</p>
            <div className="flex items-center gap-6">
              <a href="#" className="hover:text-white transition-colors">{t("home.footer.privacy")}</a>
              <a href="#" className="hover:text-white transition-colors">{t("home.footer.terms")}</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
