import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PackageSearch, RotateCcw, Store } from "lucide-react";
import { Header } from "../../features/header/Header";
import { fetchSearch, fetchSearchProducts, fetchSearchShops } from "../../features/search/api";
import type { ProductSearchResult, SearchResponse, SearchShop } from "../../features/search/types";
import type { ShopDetail } from "../../features/shop/types";
import { fetchShopDetail } from "../../features/shop/api";
import { ProductCard } from "../../features/product/ProductCard";
import { Card } from "../../shared/ui/Card";
import "./SearchPage.css";

type SearchShopView = SearchShop &
  Pick<ShopDetail, "avatar" | "ratingAverage" | "ratingCount" | "description">;

const formatNumber = (value: number) => new Intl.NumberFormat("vi-VN").format(value);

const formatPrice = (price?: number | null) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(price ?? 0);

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

export const SearchPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const keyword = searchParams.get("keyword")?.trim() || "";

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
      if (!keyword) {
        setSummary(null);
        setProductResult(null);
        setShops([]);
        setLoading(false);
        setError(null);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const [allResult, productsResult, shopResult] = await Promise.all([
          fetchSearch(keyword),
          fetchSearchProducts(buildSearchParams(searchParams)),
          fetchSearchShops(keyword),
        ]);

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
        setProductResult(productsResult);
        setShops(shopViews);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Khong the tai ket qua tim kiem.");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [keyword, searchParamsKey]);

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
  const minRatingHint = productResult?.minRating;
  const maxRatingHint = productResult?.maxRating;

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
    setSearchParams((current) =>
      removeQueryKeys(new URLSearchParams(current), ["minPrice", "maxPrice", "rating", ...facetKeys]),
    );
  };

  const toggleFacet = (key: string, value: string) => {
    setSearchParams((current) => toggleQueryValue(new URLSearchParams(current), key, value));
  };

  const applyRating = (rating: number) => {
    setSearchParams((current) => applySingleValue(new URLSearchParams(current), "rating", String(rating)));
  };

  return (
    <div className="search-page">
      <Header />
      <main className="search-page__content">
        <section className="search-toolbar">
          <div className="search-toolbar__header">
            <div>
              <p className="search-toolbar__eyebrow">Search service</p>
              <h1 className="search-toolbar__title">Kết quả tìm kiếm</h1>
              <p className="search-toolbar__subtitle">Bộ lọc động theo từ khóa, danh mục và thuộc tính sản phẩm.</p>
            </div>

            {keyword ? (
              <div className="search-toolbar__meta">
                {overview.map((item) => (
                  <div key={item.label} className="search-toolbar__metric">
                    <span className="search-toolbar__metric-label">{item.label}</span>
                    <strong className="search-toolbar__metric-value">{formatNumber(item.value)}</strong>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        {loading ? <div className="search-state search-loading">Đang tải kết quả tìm kiếm...</div> : null}
        {error ? <div className="search-state search-error">{error}</div> : null}

        {!loading && keyword ? (
          <div className="search-layout">
            <aside className="search-filters">
              <div className="search-filters__header">
                <div>
                  <p className="search-filters__eyebrow">Bộ lọc</p>
                  <h2 className="search-filters__title">Tinh chỉnh kết quả</h2>
                </div>
                <button type="button" className="search-filters__reset" onClick={clearFilters}>
                  <RotateCcw size={14} />
                  Xóa lọc
                </button>
              </div>

              <Card className="search-filter-card">
                <div className="search-filter-card__title">Khoảng giá</div>
                <form className="search-price-form" onSubmit={submitPriceFilter}>
                  <label className="search-price-field">
                    <span>Từ</span>
                    <input value={draftMinPrice} onChange={(event) => setDraftMinPrice(event.target.value)} placeholder={minPriceHint ? String(minPriceHint) : "0"} />
                  </label>
                  <label className="search-price-field">
                    <span>Đến</span>
                    <input value={draftMaxPrice} onChange={(event) => setDraftMaxPrice(event.target.value)} placeholder={maxPriceHint ? String(maxPriceHint) : "5000000"} />
                  </label>
                  <button type="submit" className="search-apply-button">
                    Áp dụng
                  </button>
                </form>
                <p className="search-filter-card__hint">
                  Gợi ý từ {formatPrice(minPriceHint)} đến {formatPrice(maxPriceHint)}
                </p>
              </Card>

              <Card className="search-filter-card">
                <div className="search-filter-card__title">Đánh giá</div>
                <div className="search-rating-row">
                  {[5, 4, 3, 2, 1].map((rating) => (
                    <button
                      key={rating}
                      type="button"
                      className={`search-chip ${searchParams.get("rating") === String(rating) ? "active" : ""}`}
                      onClick={() => applyRating(rating)}
                    >
                      {rating}+ sao
                    </button>
                  ))}
                </div>
                <p className="search-filter-card__hint">
                  Hiển thị từ {formatRating(minRatingHint)} đến {formatRating(maxRatingHint)} sao
                </p>
              </Card>

              {brandFilters.length > 0 ? (
                <Card className="search-filter-card">
                  <div className="search-filter-card__title">Thương hiệu</div>
                  <div className="search-chip-group">
                    {brandFilters.map((value) => (
                      <button
                        key={value}
                        type="button"
                        className={`search-chip ${getRepeatedValues(searchParams, "brand").includes(value) ? "active" : ""}`}
                        onClick={() => toggleFacet("brand", value)}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                </Card>
              ) : null}

              {locationFilters.length > 0 ? (
                <Card className="search-filter-card">
                  <div className="search-filter-card__title">Khu vực</div>
                  <div className="search-chip-group">
                    {locationFilters.map((value) => (
                      <button
                        key={value}
                        type="button"
                        className={`search-chip ${getRepeatedValues(searchParams, "location").includes(value) ? "active" : ""}`}
                        onClick={() => toggleFacet("location", value)}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                </Card>
              ) : null}

              {attributeFilters.map(([key, values]) => {
                if (!values.length) {
                  return null;
                }
                const selectedValues = getRepeatedValues(searchParams, key);

                return (
                  <Card key={key} className="search-filter-card">
                    <div className="search-filter-card__title">{key === "brand" ? "Thương hiệu" : key === "location" ? "Khu vực" : key}</div>
                    <div className="search-chip-group">
                      {values.map((value) => (
                        <button
                          key={value}
                          type="button"
                          className={`search-chip ${selectedValues.includes(value) ? "active" : ""}`}
                          onClick={() => toggleFacet(key, value)}
                        >
                          {value}
                        </button>
                      ))}
                    </div>
                  </Card>
                );
              })}
            </aside>

            <section className="search-results">
              <div className="search-section__header">
                <div>
                  <h2 className="search-section__title">
                    <PackageSearch size={18} style={{ marginRight: 8, verticalAlign: "text-bottom" }} />
                    Sản phẩm
                  </h2>
                  <p className="search-section__meta">Dữ liệu từ `/search/products`</p>
                </div>
                <p className="search-section__meta">{formatNumber(productResult?.products?.length ?? 0)} kết quả</p>
              </div>

              {productResult?.products?.length ? (
                <div className="product-grid search-product-grid">
                  {productResult?.products?.map((product) => (
                    <ProductCard
                      key={product.productId}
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
                <div className="search-state search-empty">Không có sản phẩm phù hợp.</div>
              )}

              <section className="search-section search-section--shops">
                <div className="search-section__header">
                  <div>
                    <h2 className="search-section__title">
                      <Store size={18} style={{ marginRight: 8, verticalAlign: "text-bottom" }} />
                      Shop
                    </h2>
                    <p className="search-section__meta">Dữ liệu từ `/search/shops`</p>
                  </div>
                  <p className="search-section__meta">{formatNumber(shops.length)} kết quả</p>
                </div>

                {shops.length > 0 ? (
                  <div className="search-shop-grid">
                    {shops.map((shop) => (
                      <Card key={shop.shopId} className="search-shop-card" onClick={() => navigate(`/shop/${shop.shopId}`)}>
                        <div className="search-shop-card__body">
                          <div className="search-shop-card__top">
                            <div className="search-shop-card__avatar">
                              {shop.avatar ? <img src={shop.avatar} alt={shop.shopName} /> : <span>{shop.shopName.charAt(0)}</span>}
                            </div>
                            <div>
                              <p className="search-shop-card__kicker">Shop</p>
                              <h3 className="search-shop-card__title">{shop.shopName}</h3>
                              <p className="search-shop-card__rating">
                                {formatRating(shop.ratingAverage)}/5 • {shop.ratingCount || 0} đánh giá
                              </p>
                            </div>
                          </div>
                          <p className="search-shop-card__text">
                            {shop.description ||
                              (shop.categories.length > 0
                                ? `Danh mục: ${shop.categories.slice(0, 3).join(", ")}`
                                : "Danh mục chưa được ghi nhận.")}
                          </p>
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="search-state search-empty">Không có shop phù hợp.</div>
                )}
              </section>
            </section>
          </div>
        ) : null}
      </main>
    </div>
  );
};
