import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PackageSearch, RotateCcw, Store, SlidersHorizontal } from "lucide-react";
import { Header } from "../../features/header/Header";
import { fetchSearch, fetchSearchProducts, fetchSearchShops } from "../../features/search/api";
import type { ProductSearchResult, SearchResponse, SearchShop } from "../../features/search/types";
import type { ShopDetail } from "../../features/shop/types";
import { fetchShopDetail } from "../../features/shop/api";
import { fetchProductDetail, fetchProducts } from "../../features/flash-sale/api/productApi";
import type { Product, ProductDetail } from "../../features/flash-sale/types";
import { getCollectionDetail } from "../../features/marketing/api";
import { ProductCard } from "../../features/product/ProductCard";
import { Card } from "../../shared/ui/Card";
import "./SearchPage.css";

type SearchShopView = SearchShop &
  Pick<ShopDetail, "avatar" | "ratingAverage" | "ratingCount" | "description">;

const formatNumber = (value: number) => new Intl.NumberFormat("vi-VN").format(value);

const formatRating = (value?: number | null) => (value && value > 0 ? value.toFixed(1) : "0.0");

const buildSearchParams = (params: URLSearchParams) => {
  const next = new URLSearchParams();
  params.forEach((value, key) => {
    if (value !== undefined && value !== null && value !== "") {
      next.append(key, value);
    }
  });
  return next;
};

const getRepeatedValues = (params: URLSearchParams, key: string) => params.getAll(key).filter(Boolean);

const toggleQueryValue = (params: URLSearchParams, key: string, value: string) => {
  const next = new URLSearchParams(params);
  const existing = next.getAll(key);
  next.delete(key);

  if (!existing.includes(value)) {
    existing.push(value);
  } else {
    existing.splice(existing.indexOf(value), 1);
  }

  existing
    .filter((item) => item && item.trim())
    .forEach((item) => next.append(key, item));

  return next;
};

const applySingleValue = (params: URLSearchParams, key: string, value: string) => {
  const next = new URLSearchParams(params);
  next.delete(key);
  if (value.trim()) {
    next.set(key, value.trim());
  }
  return next;
};

const removeQueryKeys = (params: URLSearchParams, keys: string[]) => {
  const next = new URLSearchParams(params);
  keys.forEach((key) => next.delete(key));
  return next;
};

const uniqueValues = (values: Array<string | null | undefined>) =>
  Array.from(
    new Set(
      values
        .map((value) => value?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  );

const isPromotionFilterEnabled = (params: URLSearchParams) => params.get("onPromotion") === "true";

const buildProductSearchParams = (params: URLSearchParams, keyword: string) => {
  const next = buildSearchParams(params);
  next.delete("onPromotion");

  if (keyword && !next.get("keyword")) {
    next.set("keyword", keyword);
  }
  if (!next.get("size")) {
    next.set("size", "24");
  }

  return next;
};

const toSearchProduct = (product: Product) => ({
  productId: product.productId,
  shopId: "",
  name: product.productName,
  imageUrl: product.imageUrl,
  priceFrom: product.priceFrom,
  originalPriceFrom: product.originalPriceFrom,
  onPromotion: product.onPromotion,
  promotionType: product.promotionType,
  ratingAverage: product.ratingAverage,
  ratingCount: product.ratingCount,
});

const toSearchProductFromDetail = (product: ProductDetail) => {
  const activeVariants = product.variants?.filter((variant) => variant.isActive !== false) ?? [];
  const prices = activeVariants.map((variant) => variant.price).filter((price) => typeof price === "number");
  const originalPrices = activeVariants
    .map((variant) => variant.originalPrice)
    .filter((price): price is number => typeof price === "number");
  const promotedVariant = activeVariants.find((variant) => variant.onPromotion);

  return {
    productId: product.productId,
    shopId: product.shopId,
    name: product.productName,
    category: product.category?.categoryName,
    brand: product.brand?.brandName,
    imageUrl: product.images?.[0]?.imageUrl || activeVariants.find((variant) => variant.variantImage)?.variantImage,
    priceFrom: prices.length > 0 ? Math.min(...prices) : null,
    originalPriceFrom: originalPrices.length > 0 ? Math.min(...originalPrices) : null,
    onPromotion: Boolean(promotedVariant),
    promotionType: promotedVariant?.promotionType,
    ratingAverage: product.ratingAverage,
    ratingCount: product.ratingCount,
  };
};

export const SearchPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const keyword = searchParams.get("keyword")?.trim() || "";
  const category = searchParams.get("category")?.trim() || "";
  const collectionId = searchParams.get("collection")?.trim() || "";
  const promotionOnly = isPromotionFilterEnabled(searchParams);

  const [summary, setSummary] = useState<SearchResponse | null>(null);
  const [productResult, setProductResult] = useState<ProductSearchResult | null>(null);
  const [shops, setShops] = useState<SearchShopView[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftMinPrice, setDraftMinPrice] = useState("");
  const [draftMaxPrice, setDraftMaxPrice] = useState("");
  const [draftRating, setDraftRating] = useState("");
  const searchParamsKey = useMemo(() => searchParams.toString(), [searchParams]);

  useEffect(() => {
    setDraftMinPrice(searchParams.get("minPrice") || "");
    setDraftMaxPrice(searchParams.get("maxPrice") || "");
    setDraftRating(searchParams.get("rating") || "");
  }, [searchParamsKey]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);

        if (collectionId) {
          const collection = await getCollectionDetail(collectionId);
          const products = await Promise.all(
            collection.items.map((item) => fetchProductDetail(item.productId).then(toSearchProductFromDetail)),
          );
          setSummary(null);
          setProductResult({
            products,
            filters: {},
            minPrice: null,
            maxPrice: null,
            minRating: null,
            maxRating: null,
          });
          setShops([]);
          return;
        }

        const productsResult = await fetchSearchProducts(buildProductSearchParams(searchParams, keyword));
        const visibleProducts = promotionOnly
          ? productsResult.products.filter((product) => product.onPromotion)
          : productsResult.products;

        let nextProductResult: ProductSearchResult = {
          ...productsResult,
          products: visibleProducts,
        };
        let allResult: SearchResponse | null = null;
        let shopResult: SearchShop[] = [];

        if (keyword) {
          [allResult, shopResult] = await Promise.all([
            fetchSearch(keyword),
            fetchSearchShops(keyword),
          ]);
        } else if (promotionOnly && visibleProducts.length === 0) {
          const fallbackProducts = await fetchProducts(1, 24);
          nextProductResult = {
            products: fallbackProducts.data.filter((product) => product.onPromotion).map(toSearchProduct),
            filters: {},
            minPrice: null,
            maxPrice: null,
            minRating: null,
            maxRating: null,
          };
        } else if (!category && visibleProducts.length === 0) {
          const fallbackProducts = await fetchProducts(1, 24);
          nextProductResult = {
            products: fallbackProducts.data.map(toSearchProduct),
            filters: {},
            minPrice: null,
            maxPrice: null,
            minRating: null,
            maxRating: null,
          };
        }

        const shopViews = await Promise.all(
          shopResult.map(async (shop) => {
            try {
              const detail = await fetchShopDetail(shop.shopId);
              return {
                ...shop,
                avatar: detail.avatar,
                ratingAverage: detail.ratingAverage,
                ratingCount: detail.ratingCount,
                description: detail.description,
              };
            } catch (shopError) {
              console.error(`Failed to load shop detail for ${shop.shopId}:`, shopError);
              return {
                ...shop,
                avatar: null,
                ratingAverage: null,
                ratingCount: null,
                description: null,
              };
            }
          }),
        );

        setSummary(allResult);
        setProductResult(nextProductResult);
        setShops(shopViews);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Khong the tai ket qua tim kiem.");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [category, collectionId, keyword, promotionOnly, searchParamsKey]);

  const overview = useMemo(
    () => [
      {
        label: "Sản phẩm phù hợp",
        value: summary?.products?.length ?? productResult?.products?.length ?? 0,
      },
      {
        label: "Shop liên quan",
        value: summary?.shops?.length ?? shops.length,
      },
    ],
    [productResult?.products?.length, shops.length, summary],
  );

  const filters = productResult?.filters ?? {};
  const brandFilters = useMemo(() => {
    const backendBrands = filters.brand ?? [];
    if (backendBrands.length > 0) {
      return backendBrands;
    }
    return uniqueValues(productResult?.products.map((product) => product.brand) ?? []);
  }, [filters.brand, productResult?.products]);

  const locationFilters = useMemo(() => {
    const backendLocations = filters.location ?? [];
    if (backendLocations.length > 0) {
      return backendLocations;
    }
    return uniqueValues(productResult?.products.map((product) => product.location) ?? []);
  }, [filters.location, productResult?.products]);

  const attributeFilters = useMemo(() => {
    return Object.entries(filters).filter(([key]) => key !== "brand" && key !== "location");
  }, [filters]);

  const facetKeys = useMemo(() => {
    const keys = new Set<string>();
    if (brandFilters.length > 0) {
      keys.add("brand");
    }
    if (locationFilters.length > 0) {
      keys.add("location");
    }
    attributeFilters.forEach(([key]) => keys.add(key));
    return Array.from(keys);
  }, [attributeFilters, brandFilters.length, locationFilters.length]);

  const minPriceHint = productResult?.minPrice;
  const maxPriceHint = productResult?.maxPrice;

  const submitPriceFilter = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = new URLSearchParams(searchParams);
    next.delete("minPrice");
    next.delete("maxPrice");
    next.delete("rating");

    if (draftMinPrice.trim()) {
      next.set("minPrice", draftMinPrice.trim());
    }
    if (draftMaxPrice.trim()) {
      next.set("maxPrice", draftMaxPrice.trim());
    }
    if (draftRating.trim()) {
      next.set("rating", draftRating.trim());
    }

    setSearchParams(next);
  };

  const clearFilters = () => {
    setDraftMinPrice("");
    setDraftMaxPrice("");
    setDraftRating("");
    setSearchParams((current) =>
      removeQueryKeys(new URLSearchParams(current), ["minPrice", "maxPrice", "rating", ...facetKeys]),
    );
  };

  const toggleFacet = (key: string, value: string) => {
    setSearchParams((current) => toggleQueryValue(new URLSearchParams(current), key, value));
  };

  const applyRating = (rating: number) => {
    const currentRating = searchParams.get("rating");
    if (currentRating === String(rating)) {
      setSearchParams((current) => removeQueryKeys(new URLSearchParams(current), ["rating"]));
    } else {
      setSearchParams((current) => applySingleValue(new URLSearchParams(current), "rating", String(rating)));
    }
  };

  return (
    <div className="search-page bg-[var(--bg)] text-[var(--text)]">
      <Header />
      
      <main className="w-full max-w-[1280px] mx-auto px-4 md:px-8 py-6">
        
        {/* Editorial PLP Header */}
        <section className="py-4 border-b border-[var(--border)]/70 mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <span className="text-[10px] uppercase font-sans tracking-[0.25em] text-[var(--accent)] font-semibold mb-2 block">
              Kết quả tìm kiếm
            </span>
            <h1 className="text-3xl font-serif font-bold text-[var(--text)] tracking-tight">
              {keyword ? `“${keyword}”` : promotionOnly ? "Khuyến mãi" : category ? category : "Bộ sưu tập"}
            </h1>
            <p className="text-xs text-[var(--text-muted)] font-sans mt-1">
              Bộ lọc động thông minh giúp bạn tuyển chọn sản phẩm tối giản & chất lượng.
            </p>
          </div>

          {keyword && overview.some(i => i.value > 0) && (
            <div className="flex items-center gap-4 bg-[var(--surface-2)] p-2.5 rounded-[4px] border border-[var(--border)]">
              {overview.map((item) => (
                <div key={item.label} className="text-left">
                  <span className="text-[9px] uppercase tracking-wider text-[var(--text-soft)] font-bold">{item.label}</span>
                  <strong className="block text-sm font-serif font-semibold text-[var(--primary)]">{formatNumber(item.value)}</strong>
                </div>
              ))}
            </div>
          )}
        </section>

        {loading && (
          <div className="py-12 text-center text-xs text-[var(--text-muted)] font-medium animate-pulse">
            Đang tìm kiếm và tuyển chọn những sản phẩm phù hợp...
          </div>
        )}
        
        {error && (
          <div className="p-4 bg-red-50 text-red-800 border border-red-100 text-xs rounded-[4px] mb-6">
            {error}
          </div>
        )}

        {!loading && (
          <div className="flex flex-col gap-6">
            
            {/* Redesigned Filters: Horizontal Pill-Style Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-[var(--surface-2)] border border-[var(--border)] rounded-[6px]">
              <div className="flex flex-wrap items-center gap-3.5">
                <div className="flex items-center gap-1.5 text-[var(--accent)]">
                  <SlidersHorizontal size={14} />
                  <span className="text-xs uppercase font-bold tracking-wider">{t("search.filters")}</span>
                </div>

                {/* Price range selector (compact horizontal) */}
                <form className="flex items-center gap-2" onSubmit={submitPriceFilter}>
                  <span className="text-[11px] font-bold text-[var(--text-muted)]">{t("search.priceRange")}</span>
                  <input 
                    value={draftMinPrice} 
                    onChange={(event) => setDraftMinPrice(event.target.value)} 
                    placeholder={minPriceHint ? String(minPriceHint) : "Từ"} 
                    className="w-20 text-center px-2 py-1 text-xs bg-[var(--surface)] border border-[var(--border)] rounded-[4px] outline-none focus:border-[var(--border-strong)] text-[var(--text)]"
                  />
                  <span className="text-xs text-[var(--text-soft)]">-</span>
                  <input 
                    value={draftMaxPrice} 
                    onChange={(event) => setDraftMaxPrice(event.target.value)} 
                    placeholder={maxPriceHint ? String(maxPriceHint) : "Đến"} 
                    className="w-20 text-center px-2 py-1 text-xs bg-[var(--surface)] border border-[var(--border)] rounded-[4px] outline-none focus:border-[var(--border-strong)] text-[var(--text)]"
                  />
                  <button type="submit" className="px-3 py-1 bg-[var(--primary)] text-[#FAF7F2] text-[10px] font-bold rounded-[4px] uppercase tracking-wider hover:bg-[var(--primary-hover)] transition-colors cursor-pointer border-none">
                    Lọc
                  </button>
                </form>

                <div className="hidden lg:block w-[1px] h-4 bg-[var(--border)] mx-1" />

                {/* Rating select */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-[var(--text-muted)]">{t("search.rating")}</span>
                  <div className="flex items-center gap-1">
                    {[5, 4, 3].map((rating) => (
                      <button
                        key={rating}
                        type="button"
                        className={`px-2.5 py-1 text-[10px] font-semibold border rounded-[4px] transition-colors cursor-pointer border-solid ${searchParams.get("rating") === String(rating) ? "bg-[var(--accent)] text-[#FAF7F2] border-[var(--accent)]" : "bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:border-[var(--border-strong)]"}`}
                        onClick={() => applyRating(rating)}
                      >
                        {rating}★+
                      </button>
                    ))}
                  </div>
                </div>

                {/* Brands (if available) */}
                {brandFilters.length > 0 && (
                  <>
                    <div className="hidden lg:block w-[1px] h-4 bg-[var(--border)] mx-1" />
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-[var(--text-muted)]">{t("search.brand")}</span>
                      <div className="flex items-center gap-1 flex-wrap">
                        {brandFilters.slice(0, 4).map((value) => (
                          <button
                            key={value}
                            type="button"
                            className={`px-2.5 py-1 text-[10px] font-semibold border rounded-[4px] transition-colors cursor-pointer border-solid ${getRepeatedValues(searchParams, "brand").includes(value) ? "bg-[var(--accent)] text-[#FAF7F2] border-[var(--accent)]" : "bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:border-[var(--border-strong)]"}`}
                            onClick={() => toggleFacet("brand", value)}
                          >
                            {value}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Location Filters */}
                {locationFilters.length > 0 && (
                  <>
                    <div className="hidden lg:block w-[1px] h-4 bg-[var(--border)] mx-1" />
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-[var(--text-muted)]">{t("search.area")}</span>
                      <div className="flex items-center gap-1">
                        {locationFilters.slice(0, 3).map((value) => (
                          <button
                            key={value}
                            type="button"
                            className={`px-2.5 py-1 text-[10px] font-semibold border rounded-[4px] transition-colors cursor-pointer border-solid ${getRepeatedValues(searchParams, "location").includes(value) ? "bg-[var(--accent)] text-[#FAF7F2] border-[var(--accent)]" : "bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:border-[var(--border-strong)]"}`}
                            onClick={() => toggleFacet("location", value)}
                          >
                            {value}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Reset Filters */}
              <button 
                type="button" 
                className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold text-[var(--text-muted)] hover:text-[var(--primary)] border border-solid border-[var(--border)] hover:border-[var(--border-strong)] bg-[var(--surface)] rounded-[4px] transition-colors cursor-pointer" 
                onClick={clearFilters}
              >
                <RotateCcw size={11} />
                Xóa bộ lọc
              </button>
            </div>

            {/* Main Full-Width Content (No Vertical Sidebar) */}
            <div className="w-full space-y-12">
              
              {/* Product Listing Section */}
              <section className="search-section">
                <div className="flex items-end justify-between mb-4 pb-2 border-b border-[var(--border)]/55">
                  <h2 className="text-lg font-serif font-semibold text-[var(--text)] flex items-center gap-2">
                    <PackageSearch size={16} className="text-[var(--accent)]" />
                    Sản phẩm tuyển chọn
                  </h2>
                  <span className="text-xs text-[var(--text-soft)] font-medium">
                    {formatNumber(productResult?.products?.length ?? 0)} sản phẩm được tìm thấy
                  </span>
                </div>

                {productResult?.products?.length ? (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {productResult?.products?.map((product) => (
                      <ProductCard
                        key={product.productId}
                        productId={product.productId}
                        title={product.name}
                        imageUrl={product.imageUrl}
                        price={product.priceFrom}
                        originalPrice={product.originalPriceFrom}
                        ratingAverage={product.ratingAverage}
                        ratingCount={product.ratingCount}
                        onPromotion={product.onPromotion}
                        promotionType={product.promotionType}
                        onClick={() => navigate(`/product/${product.productId}`)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center text-xs text-[var(--text-soft)] bg-[var(--surface-2)] rounded-[6px] border border-dashed border-[var(--border)]">
                    Không tìm thấy sản phẩm nào phù hợp với bộ lọc đã chọn.
                  </div>
                )}
              </section>

              {/* Shop Results Section */}
              {keyword && <section className="search-section">
                <div className="flex items-end justify-between mb-4 pb-2 border-b border-[var(--border)]/55">
                  <h2 className="text-lg font-serif font-semibold text-[var(--text)] flex items-center gap-2">
                    <Store size={16} className="text-[var(--accent)]" />
                    Cửa hàng liên quan
                  </h2>
                  <span className="text-xs text-[var(--text-soft)] font-medium">
                    {formatNumber(shops.length)} cửa hàng
                  </span>
                </div>

                {shops.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {shops.map((shop) => (
                      <Card 
                        key={shop.shopId} 
                        hoverable 
                        className="p-4 flex flex-col justify-between gap-4 cursor-pointer hover:border-[var(--border-strong)] transition-all bg-[var(--surface)] border border-[var(--border)]" 
                        onClick={() => navigate(`/shop/${shop.shopId}`)}
                      >
                        <div className="flex items-start gap-3.5">
                          <div className="w-12 h-12 rounded-[4px] overflow-hidden bg-[var(--surface-2)] flex items-center justify-center text-[var(--text-muted)] font-bold text-lg border border-[var(--border)] flex-shrink-0">
                            {shop.avatar ? <img src={shop.avatar} alt={shop.shopName} className="w-full h-full object-cover" /> : <span>{shop.shopName.charAt(0).toUpperCase()}</span>}
                          </div>
                          <div>
                            <span className="text-[9px] uppercase tracking-wider text-[var(--accent)] font-bold">{t("search.shop")}</span>
                            <h3 className="text-sm font-serif font-bold text-[var(--text)] leading-tight">{shop.shopName}</h3>
                            <p className="text-[10px] text-[var(--text-soft)] mt-0.5">
                              {formatRating(shop.ratingAverage)}★ · {shop.ratingCount || 0} đánh giá
                            </p>
                          </div>
                        </div>
                        <p className="text-xs text-[var(--text-muted)] leading-relaxed line-clamp-2">
                          {shop.description ||
                            (shop.categories.length > 0
                              ? `Chuyên dòng sản phẩm: ${shop.categories.slice(0, 3).join(", ")}`
                              : "Cửa hàng thời trang phong cách sống tối giản.")}
                        </p>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center text-xs text-[var(--text-soft)] bg-[var(--surface-2)] rounded-[6px] border border-dashed border-[var(--border)]">
                    Không tìm thấy cửa hàng nào liên quan tới từ khóa tìm kiếm.
                  </div>
                )}
              </section>}

            </div>
          </div>
        )}

      </main>
    </div>
  );
};
