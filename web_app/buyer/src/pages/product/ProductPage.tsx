import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronLeft } from "lucide-react";
import { Header } from "../../features/header/Header";
import { fetchProductDetail } from "../../features/flash-sale/api/productApi";
import { fetchShopDetail } from "../../features/shop/api";
import { useChat } from "../../features/chat";
import { cartApi } from "../../features/cart/api/cartApi";
import { saveOrderDraft } from "../../features/order/utils/orderDraft";
import { createProductOrderDraft } from "../../features/order/utils/draftFactory";
import { ReviewStars } from "../../features/review/components/ReviewStars";
import { ProductReviewsSection } from "../../features/review/components/ProductReviewsSection";
import { TryOnModal } from "../../features/product/components/TryOnModal";
import {
    calculateSiteWideDisplayPrice,
    canApplySiteWideDiscount,
    formatSiteWideDiscountValue,
    useSiteWideDiscount,
} from "../../features/discounts/SiteWideDiscountProvider";
import type { ProductDetail, ClassificationOption, Variant } from "../../features/flash-sale/types/index";
import type { CartItemAddRequest } from "../../features/cart/types/index";
import type { ShopDetail } from "../../features/shop/types";
import "./ProductPage.css";

interface ProductPageProps {
    productId?: string;
    onBack?: () => void;
}

const formatCurrency = (value: number) =>
    new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(value);

const formatRating = (value?: number | null) => (value && value > 0 ? value.toFixed(1) : "0.0");

const resolveTryOnType = (category?: ProductDetail["category"] | null) => {
    const configuredType = category?.tryOnType;
    if (configuredType === "upper" || configuredType === "lower") {
        return configuredType;
    }

    const categoryText = `${category?.categoryName || ""} ${category?.categoryPath || ""}`
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
    if (categoryText.includes("ao") || categoryText.includes("shirt") || categoryText.includes("top")) {
        return "upper";
    }
    if (categoryText.includes("quan") || categoryText.includes("pants") || categoryText.includes("trouser")) {
        return "lower";
    }

    return "";
};

export const ProductPage = ({ productId = "1", onBack }: ProductPageProps) => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const { id } = useParams<{ id?: string }>();
    const effectiveProductId = id || productId;
    const [product, setProduct] = useState<ProductDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedImage, setSelectedImage] = useState(0);
    const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
    const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
    const [shopInfo, setShopInfo] = useState<ShopDetail | null>(null);
    const [isTryOnOpen, setIsTryOnOpen] = useState(false);
    const { discount: siteWideDiscount } = useSiteWideDiscount();
    const { openChat } = useChat();

    const getPromotionLabel = (promotionType?: string | null) => {
        return promotionType === "FLASH_SALE" ? t("header.flashSale") : "Sale";
    };

    const hasSiteWideDiscount = canApplySiteWideDiscount(
        siteWideDiscount,
        Boolean(selectedVariant?.onPromotion),
    );
    const siteWideDiscountValue = siteWideDiscount
        ? formatSiteWideDiscountValue(siteWideDiscount, i18n.language)
        : "";
    const siteWideDisplayPrice = calculateSiteWideDisplayPrice(
        siteWideDiscount,
        Boolean(selectedVariant?.onPromotion),
        selectedVariant?.price,
    );

    const handleBack = () => {
        if (onBack) {
            onBack();
        } else {
            navigate("/");
        }
    };

    const getSelectedOptionIds = (): string[] => {
        return Object.values(selectedOptions).filter(id => id);
    };

    const findMatchingVariant = (selectedOpts: Record<string, string>): Variant | null => {
        if (!product || product.variants.length === 0) return null;

        const selectedOptionIds = Object.values(selectedOpts).filter(id => id);
        if (selectedOptionIds.length === 0) return null;

        const matchingVariant = product.variants.find((variant) => {
            const variantOptionIds = variant.options.map(vo => vo.option.optionId);
            return selectedOptionIds.every(id => variantOptionIds.includes(id)) &&
                   variantOptionIds.length === selectedOptionIds.length;
        });

        return matchingVariant || null;
    };

    const handleAddToCart = async () => {
        if (!product || !selectedVariant) {
            alert(t("product.detail.selectVariant"));
            return;
        }

        const cartItem: CartItemAddRequest = {
            productId: product.productId,
            variantId: selectedVariant.variantId,
            quantity: 1
        };

        try {
            await cartApi.addItemToCart(cartItem);
            alert(t("common.success"));
        } catch (error) {
            alert(t("common.error") + ': ' + (error instanceof Error ? error.message : 'Unknown error'));
        }
    };

    const handleBuyNow = () => {
        if (!product || !selectedVariant) {
            alert(t("product.detail.selectVariant"));
            return;
        }

        if (selectedVariant.stockQuantity <= 0) {
            alert(t("products.outOfStock"));
            return;
        }

        const draft = createProductOrderDraft({
            productId: product.productId,
            variantId: selectedVariant.variantId,
            quantity: 1,
            productName: product.productName,
            imageUrl: selectedVariant.variantImage || product.images[0]?.imageUrl || '',
            price: selectedVariant.price,
            skuCode: selectedVariant.sku,
            shopId: product.shopId,
        });

        saveOrderDraft(draft);
        navigate('/order', { state: { draft } });
    };

    const handleOpenShopChat = () => {
        if (!product?.userId) {
            return;
        }

        openChat({
            participantId: product.userId,
            title: shopInfo?.name || product.productName,
            avatar: shopInfo?.avatar,
        });
    };

    const handleViewShop = () => {
        if (!product?.shopId) {
            return;
        }

        navigate(`/shop/${product.shopId}`);
    };

    const handleOpenTryOn = () => {
        if (!isTryOnCategory) {
            alert(t("product.tryOnMissing"));
            return;
        }
        if (!selectedTryOnImageUrl) {
            alert("Variant đang chọn chưa có ảnh trang phục để thử đồ.");
            return;
        }

        setIsTryOnOpen(true);
    };

    const selectedDisplayImageUrl =
        selectedVariant?.variantImage ||
        product?.images?.[selectedImage]?.imageUrl ||
        product?.images?.[0]?.imageUrl ||
        "";
    const selectedTryOnImageUrl = selectedVariant?.variantImage || "";
    const tryOnType = resolveTryOnType(product?.category);
    const isTryOnCategory = Boolean(tryOnType);
    const canTryOn = isTryOnCategory && Boolean(selectedTryOnImageUrl);

    useEffect(() => {
        const loadProduct = async () => {
            try {
                setLoading(true);
                setError(null);
                const data = await fetchProductDetail(effectiveProductId);
                setProduct(data);
                setShopInfo(null);

                if (data.shopId) {
                    try {
                        const shop = await fetchShopDetail(data.shopId);
                        setShopInfo(shop);
                    } catch (shopError) {
                        console.warn("Failed to load shop info:", shopError);
                    }
                }

                const initOptions: Record<string, string> = {};
                data.classifications.forEach(classification => {
                    if (classification.options.length > 0) {
                        initOptions[classification.classificationId] = classification.options[0].optionId;
                    }
                });
                setSelectedOptions(initOptions);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load product');
                console.error('Error loading product:', err);
            } finally {
                setLoading(false);
            }
        };

        loadProduct();
    }, [effectiveProductId]);

    useEffect(() => {
        const selectedIds = getSelectedOptionIds();
        console.log("Selected IDs:", selectedIds);
        
        const matchingVariant = findMatchingVariant(selectedOptions);
        setSelectedVariant(matchingVariant);
    }, [selectedOptions, product]);

    useEffect(() => {
        if (!product || !selectedVariant?.variantImage) return;

        const matchingImageIndex = product.images.findIndex((image) => image.imageUrl === selectedVariant.variantImage);
        if (matchingImageIndex >= 0) {
            setSelectedImage(matchingImageIndex);
        }
    }, [product, selectedVariant]);

    if (loading) {
        return (
            <div className="product-page bg-[var(--bg)] min-h-screen">
                <Header />
                <div className="max-w-[1280px] mx-auto px-4 py-24 text-center text-xs text-[var(--text-soft)] animate-pulse">
                    {t("common.loading")}
                </div>
            </div>
        );
    }

    if (error || !product) {
        return (
            <div className="product-page bg-[var(--bg)] min-h-screen">
                <Header />
                <div className="max-w-[1280px] mx-auto px-4 py-24 text-center">
                    <div className="p-4 bg-red-50 text-red-800 border border-red-100 text-xs rounded-[4px]">
                        {error || t("common.error")}
                    </div>
                    <button onClick={handleBack} className="mt-4 px-4 py-2 bg-[var(--primary)] text-white text-xs font-bold rounded-[4px] cursor-pointer border-none uppercase tracking-wider">
                        Quay lại
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="product-page bg-[var(--bg)] text-[var(--text)] flex flex-col min-h-screen">
            <Header />
            
            {/* dense breadcrumbs bar */}
            <div className="w-full border-b border-[var(--border)] bg-[var(--surface-2)]">
                <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-3 flex items-center justify-between">
                    <button 
                        onClick={handleBack}
                        className="flex items-center gap-1 text-xs uppercase font-bold tracking-widest text-[var(--text-muted)] hover:text-[var(--primary)] bg-transparent border-none cursor-pointer p-0"
                    >
                        <ChevronLeft size={14} />
                        Quay lại
                    </button>
                    <span className="text-[9px] uppercase font-sans tracking-widest text-[var(--text-soft)] font-bold">
                        Product Details
                    </span>
                </div>
            </div>

            <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 md:px-8 py-6">
                
                {/* 12-column grid system */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12 items-start">
                    
                    {/* Left: Image Gallery (lg:col-span-7) */}
                    <div className="lg:col-span-7 space-y-4">
                        {/* Main aspect 3:4 container */}
                        <div className="relative aspect-[3/4] rounded-[6px] overflow-hidden border border-[var(--border)] bg-[var(--surface-2)] shadow-sm flex items-center justify-center">
                            {selectedDisplayImageUrl ? (
                                <img
                                    src={selectedDisplayImageUrl}
                                    alt={product.productName}
                                    className="w-full h-full object-cover select-none"
                                />
                            ) : (
                                <span className="text-xs text-[var(--text-soft)] uppercase font-semibold tracking-wider">
                                    {t("product.detail.noImage")}
                                </span>
                            )}

                            {/* Discount Tag on Image */}
                            {selectedVariant?.onPromotion && (
                                <div className="absolute top-4 left-4 bg-[var(--accent)] text-white text-[10px] font-bold tracking-wider px-2.5 py-1 rounded-[2px] uppercase shadow-md z-10">
                                    {getPromotionLabel(selectedVariant.promotionType)}
                                </div>
                            )}
                        </div>

                        {/* Thumbnails */}
                        {product.images.length > 1 && (
                            <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-none">
                                {product.images.map((img, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => setSelectedImage(idx)}
                                        className={`w-16 h-20 rounded-[4px] border border-solid overflow-hidden bg-[var(--surface-2)] transition-all flex-shrink-0 cursor-pointer p-0 ${selectedImage === idx ? 'border-2 border-[var(--primary)]' : 'border-[var(--border)] hover:border-[var(--border-strong)]'}`}
                                    >
                                        <img src={img.imageUrl} alt="" className="w-full h-full object-cover" />
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Try-On Banner */}
                        {isTryOnCategory && (
                            <div className="p-5 rounded-[6px] bg-[var(--surface-2)] border border-[var(--border)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
                                <div>
                                    <span className="text-[9px] uppercase tracking-[0.2em] text-[var(--accent)] font-bold mb-1 block">
                                        Virtual Fitting Room
                                    </span>
                                    <h3 className="text-base font-serif font-bold text-[var(--text)] tracking-wide">{t("product.aiTryOnTitle")}</h3>
                                    <p className="text-xs text-[var(--text-muted)] leading-relaxed font-sans max-w-sm mt-1">
                                        Xem sản phẩm trông thế nào trên cơ thể bạn bằng công nghệ thử đồ thông minh của Atelier.
                                    </p>
                                </div>
                                <button
                                    onClick={handleOpenTryOn}
                                    className="px-4 py-2 bg-[var(--primary)] text-[#FAF7F2] text-xs font-semibold uppercase tracking-wider rounded-[4px] hover:bg-[var(--primary-hover)] border-none cursor-pointer flex-shrink-0 shadow-sm"
                                >
                                    Thử đồ ngay
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Right: Info, Selectors, Checkout actions (lg:col-span-5) */}
                    <div className="lg:col-span-5 space-y-6">
                        
                        {/* Title & Brand heading */}
                        <div>
                            <div className="flex items-center gap-1.5 text-[9px] uppercase font-sans tracking-widest text-[var(--text-soft)] font-bold mb-1">
                                <span>{product.brand?.brandName || "Atelier Select"}</span>
                                <span>•</span>
                                <span>{product.category?.categoryName}</span>
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[var(--text)] tracking-tight leading-tight mb-2">
                                {product.productName}
                            </h1>
                            
                            {/* Star rating summary */}
                            <div className="flex items-center gap-2 pb-3 border-b border-[var(--border)]/55">
                                <ReviewStars value={Math.round(product.ratingAverage || 0)} disabled />
                                <span className="text-xs font-bold text-[var(--text)] mt-0.5">{formatRating(product.ratingAverage)}</span>
                                <span className="text-xs text-[var(--text-soft)] mt-0.5">({product.ratingCount || 0} đánh giá)</span>
                            </div>
                        </div>

                        {/* Pricing details */}
                        <div className="bg-[var(--surface-2)] p-4 rounded-[6px] border border-[var(--border)]/80">
                            <span className="text-[9px] uppercase tracking-wider text-[var(--text-soft)] font-bold block mb-1">{t("product.detail.price")}</span>
                            
                            {selectedVariant ? (
                                <div className="space-y-1">
                                    <div className="flex items-baseline gap-2.5">
                                        <span className="text-2xl font-bold text-[var(--accent)]">
                                            {formatCurrency(siteWideDisplayPrice ?? selectedVariant.price)}
                                        </span>
                                        {siteWideDisplayPrice != null ? (
                                            <span className="text-xs text-[var(--text-soft)] line-through">
                                                {formatCurrency(selectedVariant.price)}
                                            </span>
                                        ) : selectedVariant.onPromotion &&
                                        selectedVariant.originalPrice &&
                                        selectedVariant.originalPrice > selectedVariant.price ? (
                                            <span className="text-xs text-[var(--text-soft)] line-through">
                                                {formatCurrency(selectedVariant.originalPrice)}
                                            </span>
                                        ) : null}
                                    </div>
                                    <div className="text-[11px] text-[var(--text-muted)]">
                                        Mã SKU: <span className="font-semibold text-[var(--text)]">{selectedVariant.sku}</span>
                                    </div>
                                    {hasSiteWideDiscount ? (
                                        <div className="mt-2 rounded-[4px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-2 text-[11px] font-semibold text-[var(--accent)]">
                                            {siteWideDisplayPrice != null
                                                ? t("siteWideDiscount.estimatedProductPrice", { value: siteWideDiscountValue })
                                                : t("siteWideDiscount.productOffer", { value: siteWideDiscountValue })}
                                        </div>
                                    ) : null}
                                    <div className="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5 mt-1">
                                        Trạng thái: 
                                        <span className={`font-bold ${selectedVariant.stockQuantity > 0 ? 'text-[var(--accent-sage)]' : 'text-red-500'}`}>
                                            {selectedVariant.stockQuantity > 0 ? `Còn hàng (${selectedVariant.stockQuantity} sp)` : "Hết hàng"}
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-xs font-semibold text-[var(--text-soft)] py-1.5">
                                    Vui lòng chọn phân loại sản phẩm dưới đây...
                                </div>
                            )}
                        </div>

                        {/* Classifications */}
                        {product.classifications.length > 0 && (
                            <div className="space-y-4">
                                {product.classifications.map((classification) => (
                                    <div key={classification.classificationId} className="space-y-1.5">
                                        <h4 className="text-xs uppercase font-bold tracking-wider text-[var(--text-muted)]">
                                            {classification.classificationName}
                                        </h4>
                                        <div className="flex flex-wrap gap-2">
                                            {classification.options.map((option: ClassificationOption) => {
                                                const optionVariants = product.variants.filter((variant) =>
                                                    variant.options.some((entry) => entry.option.optionId === option.optionId)
                                                );
                                                const promotedVariant = optionVariants.find((variant) => variant.onPromotion);
                                                const isSelected = selectedOptions[classification.classificationId] === option.optionId;

                                                return (
                                                    <button
                                                        key={option.optionId}
                                                        onClick={() => setSelectedOptions({
                                                            ...selectedOptions,
                                                            [classification.classificationId]: option.optionId
                                                        })}
                                                        className={`px-3 py-1.5 text-xs font-semibold border border-solid rounded-[4px] transition-all cursor-pointer ${isSelected ? 'bg-[var(--primary)] text-[#FAF7F2] border-[var(--primary)] shadow-sm' : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:border-[var(--border-strong)]'}`}
                                                    >
                                                        <span>{option.optionName}</span>
                                                        {promotedVariant?.onPromotion && (
                                                            <span className="ml-1 text-[8px] uppercase tracking-wide text-[var(--accent-rose)] font-bold">
                                                                Sale
                                                            </span>
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Main Buttons - Cozy aesthetic (espresso / terracotta) */}
                        <div className="flex flex-col sm:flex-row gap-3 pt-3 border-t border-[var(--border)]/50">
                            <button
                                onClick={handleAddToCart}
                                disabled={!selectedVariant || selectedVariant.stockQuantity <= 0}
                                className="flex-1 py-3 px-5 bg-[var(--primary)] text-[#FAF7F2] text-xs font-bold uppercase tracking-wider rounded-[4px] hover:bg-[var(--primary-hover)] disabled:bg-[var(--border)] disabled:text-[var(--text-soft)] disabled:cursor-not-allowed transition-all border-none shadow-sm cursor-pointer"
                            >
                                Thêm vào giỏ
                            </button>
                            <button
                                onClick={handleBuyNow}
                                disabled={!selectedVariant || selectedVariant.stockQuantity <= 0}
                                className="flex-1 py-3 px-5 bg-[var(--accent)] text-white text-xs font-bold uppercase tracking-wider rounded-[4px] hover:bg-[var(--border-strong)] disabled:bg-[var(--border)] disabled:text-[var(--text-soft)] disabled:cursor-not-allowed transition-all border-none shadow-sm cursor-pointer"
                            >
                                Mua ngay
                            </button>
                        </div>

                        {/* Shop Profile details */}
                        <div className="p-4 bg-[var(--surface-2)] border border-[var(--border)] rounded-[6px]">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-11 h-11 rounded-[4px] overflow-hidden bg-[var(--surface)] flex items-center justify-center text-[var(--text-muted)] font-bold text-base border border-[var(--border)] flex-shrink-0">
                                    {shopInfo?.avatar ? (
                                        <img src={shopInfo.avatar} alt={shopInfo.name} className="w-full h-full object-cover" />
                                    ) : (
                                        <span>{shopInfo?.name?.charAt(0).toUpperCase() || 'S'}</span>
                                    )}
                                </div>
                                <div>
                                    <span className="text-[9px] uppercase tracking-wider text-[var(--text-soft)] font-bold">{t("product.detail.shopInfo")}</span>
                                    <h3 className="text-xs font-serif font-bold text-[var(--text)] leading-tight">
                                        {shopInfo?.name || t("common.loading")}
                                    </h3>
                                    <p className="text-[10px] text-[var(--text-soft)] mt-0.5">
                                        {formatRating(shopInfo?.ratingAverage)}★ · {shopInfo?.ratingCount || 0} đánh giá
                                    </p>
                                </div>
                            </div>
                            <p className="text-xs text-[var(--text-muted)] leading-relaxed mb-4 font-sans">
                                {shopInfo?.description || "Cửa hàng phong cách sống, cam kết chất lượng sản phẩm chuẩn mực."}
                            </p>
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    onClick={handleOpenShopChat}
                                    disabled={!product?.userId}
                                    className="py-2 px-3 border border-solid border-[var(--primary)] text-[var(--primary)] font-bold text-[11px] rounded-[4px] bg-transparent hover:bg-[var(--surface)] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Nhắn tin shop
                                </button>
                                <button
                                    onClick={handleViewShop}
                                    disabled={!product?.shopId}
                                    className="py-2 px-3 bg-[var(--surface)] hover:bg-[var(--border)] border border-solid border-[var(--border)] text-[var(--text)] font-bold text-[11px] rounded-[4px] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Xem cửa hàng
                                </button>
                            </div>
                        </div>

                        {/* Description & specs */}
                        <div className="space-y-4 pt-4 border-t border-[var(--border)]/55">
                            {product.description && (
                                <div className="space-y-1">
                                    <h4 className="text-xs uppercase font-bold tracking-wider text-[var(--text-muted)]">{t("product.detail.description")}</h4>
                                    <p className="text-xs text-[var(--text-muted)] leading-relaxed font-sans">{product.description}</p>
                                </div>
                            )}

                            {/* Specifications Table */}
                            {(product.attributes.length > 0 || product.shipping) && (
                                <div className="space-y-2">
                                    <h4 className="text-xs uppercase font-bold tracking-wider text-[var(--text-muted)]">{t("product.details")}</h4>
                                    <div className="border border-solid border-[var(--border)] rounded-[6px] overflow-hidden text-xs">
                                        {product.attributes.map((attr) => (
                                            <div key={attr.attributeId} className="flex justify-between p-2.5 border-b border-solid border-[var(--border)]/50 bg-[var(--surface)]">
                                                <span className="text-[var(--text-soft)]">{attr.attributeName}</span>
                                                <span className="font-semibold text-[var(--text)]">{attr.attributeValue}</span>
                                            </div>
                                        ))}
                                        <div className="flex justify-between p-2.5 border-b border-solid border-[var(--border)]/50 bg-[var(--surface)]">
                                            <span className="text-[var(--text-soft)]">{t("product.detail.origin")}</span>
                                            <span className="font-semibold text-[var(--text)]">{product.originCountry}</span>
                                        </div>
                                        {product.shipping && (
                                            <>
                                                <div className="flex justify-between p-2.5 border-b border-solid border-[var(--border)]/50 bg-[var(--surface)]">
                                                    <span className="text-[var(--text-soft)]">{t("product.detail.weight")}</span>
                                                    <span className="font-semibold text-[var(--text)]">{product.shipping.packageWeight}g</span>
                                                </div>
                                                <div className="flex justify-between p-2.5 bg-[var(--surface)]">
                                                    <span className="text-[var(--text-soft)]">{t("product.detail.dimensions")}</span>
                                                    <span className="font-semibold text-[var(--text)] text-right">
                                                        {product.shipping.packageLength} x {product.shipping.packageWidth} x {product.shipping.packageHeight} cm
                                                    </span>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                    </div>
                </div>

                {/* Reviews */}
                <section className="mt-12 pt-8 border-t border-[var(--border)]/65">
                    <ProductReviewsSection productId={product.productId} />
                </section>

            </main>

            {canTryOn ? (
                <TryOnModal
                    open={isTryOnOpen}
                    onClose={() => setIsTryOnOpen(false)}
                    productName={product.productName}
                    productImageUrl={selectedTryOnImageUrl}
                    tryOnType={tryOnType}
                />
            ) : null}
        </div>
    );
};
