import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronLeft, Heart, Share2 } from "lucide-react";
import { Button } from "../../shared/ui/Button";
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

export const ProductPage = ({ productId = "1", onBack }: ProductPageProps) => {
    const { t } = useTranslation();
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
    const { openChat } = useChat();

    const getPromotionLabel = (promotionType?: string | null) => {
        return promotionType === "FLASH_SALE" ? t("header.flashSale") : "Sale";
    };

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

    // Hàm tìm variant phù hợp dựa trên selectedOptions
    const findMatchingVariant = (selectedOpts: Record<string, string>): Variant | null => {
        if (!product || product.variants.length === 0) return null;

        const selectedOptionIds = Object.values(selectedOpts).filter(id => id);
        if (selectedOptionIds.length === 0) return null;

        // Tìm variant có các options trùng khớp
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
        if (!product?.category?.tryOnType || !product?.images?.length) {
            alert("Product needs a try-on type and thumbnail images.");
            return;
        }

        setIsTryOnOpen(true);
    };

    const selectedTryOnImageUrl =
        product?.images?.[selectedImage]?.imageUrl ||
        product?.images?.[0]?.imageUrl ||
        selectedVariant?.variantImage ||
        "";
    const tryOnType = product?.category?.tryOnType || "";
    const canTryOn = Boolean(tryOnType && selectedTryOnImageUrl);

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
        console.log("--- Selected Option IDs ---");
        console.log("Object format:", selectedOptions);
        console.log("Array format (Combined):", selectedIds);
        
        // Find matching variant
        const matchingVariant = findMatchingVariant(selectedOptions);
        setSelectedVariant(matchingVariant);
        console.log("Selected Variant:", matchingVariant);
    }, [selectedOptions, product]);

    if (loading) {
        return (
            <div className="product-page-container">
                <Header />
                <header className="product-header">
                    <button className="product-header-btn" onClick={handleBack}>
                        <ChevronLeft size={24} />
                    </button>
                    <span style={{ fontSize: '14px', fontWeight: '600' }}>{t("product.detail.title")}</span>
                </header>
                <div className="product-loading">
                    {t("common.loading")}
                </div>
            </div>
        );
    }

    if (error || !product) {
        return (
            <div className="product-page-container">
                <Header />
                <header className="product-header">
                    <button className="product-header-btn" onClick={handleBack}>
                        <ChevronLeft size={24} />
                    </button>
                    <span style={{ fontSize: '14px', fontWeight: '600' }}>{t("product.detail.title")}</span>
                </header>
                <div className="product-error">
                    {error || t("common.error")}
                </div>
            </div>
        );
    }

    return (
        <div className="product-page-container">
            <Header />
            <header className="product-header">
                <button className="product-header-btn" onClick={handleBack}>
                    <ChevronLeft size={24} />
                </button>
                <span style={{ fontSize: '14px', fontWeight: '600' }}>{t("product.detail.title")}</span>
            </header>

            <div className="product-content">
                <div className="product-wrapper">
                    {/* Product Images */}
                    <div className="product-images-container">
                        {product.images.length > 0 ? (
                            <img
                                src={product.images[selectedImage]?.imageUrl}
                                alt={product.productName}
                                className="product-main-image"
                            />
                        ) : (
                            <span className="product-image-placeholder">{t("product.detail.noImage")}</span>
                        )}
                    </div>

                    {/* Image Thumbnails */}
                    {product.images.length > 1 && (
                        <div className="product-thumbnails">
                            {product.images.map((img, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => setSelectedImage(idx)}
                                    className={`product-thumbnail-btn ${selectedImage === idx ? 'selected' : ''}`}
                                >
                                    <img src={img.imageUrl} alt="" className="product-thumbnail-img" />
                                </button>
                            ))}
                        </div>
                    )}

                    {canTryOn ? (
                        <div className="try-on-cta">
                            <div className="try-on-cta__content">
                                <div className="try-on-cta__eyebrow">{t("product.detail.tryOn.eyebrow")}</div>
                                <h3 className="try-on-cta__title">{t("product.detail.tryOn.title")}</h3>
                                <p className="try-on-cta__description">
                                    {t("product.detail.tryOn.description")}
                                </p>
                            </div>
                            <Button
                                onClick={handleOpenTryOn}
                                className="try-on-cta__button"
                                style={{ backgroundColor: "#111827", color: "#fff" }}
                            >
                                {t("product.detail.tryOn.button")}
                            </Button>
                        </div>
                    ) : null}

                    {/* Product Info */}
                    <div className="product-info">
                        {/* Brand & Category */}
                        <div className="product-category">
                            <span>{product.category?.categoryName || t("product.detail.category")}</span>
                            <span>•</span>
                            <span>{product.brand?.brandName || t("product.detail.noBrand")}</span>
                        </div>

                        {/* Title */}
                        <h1 className="product-title">{product.productName}</h1>

                        <div className="product-brand-row">
                            <span className="product-brand-label">{t("product.detail.brand")}</span>
                            <span className="product-brand-value">
                                {product.brand?.brandName || t("product.detail.noBrand")}
                            </span>
                        </div>

                        <div className="product-rating-card">
                            <div>
                                <div className="product-rating-label">{t("product.detail.rating")}</div>
                                <div className="product-rating-score">
                                    <strong>{formatRating(product.ratingAverage)}</strong>
                                    <span>/5</span>
                                </div>
                                <div className="product-rating-count">
                                    {t("product.detail.reviews", { count: product.ratingCount || 0 })}
                                </div>
                            </div>
                            <ReviewStars value={Math.round(product.ratingAverage || 0)} disabled />
                        </div>

                        {/* Shop Info Card */}
                        <div className="shop-info-card">
                            <div className="shop-info-header">
                                <div className="shop-avatar">
                                    {shopInfo?.avatar ? (
                                        <img src={shopInfo.avatar} alt={shopInfo.name} className="shop-avatar-img" />
                                    ) : (
                                        <span>{shopInfo?.name?.charAt(0).toUpperCase() || 'S'}</span>
                                    )}
                                </div>
                                <div className="shop-details">
                                    <div className="shop-label">{t("product.detail.shopInfo")}</div>
                                    <div className="shop-name">{shopInfo?.name || t("common.loading")}</div>
                                    <div className="shop-description">
                                        {shopInfo?.description || 'Shop description for this product.'}
                                    </div>
                                </div>
                            </div>

                            <div className="shop-rating-mini">
                                <strong>{formatRating(shopInfo?.ratingAverage)}</strong>
                                <span>/5</span>
                                <span>·</span>
                                <span>{t("product.detail.reviews", { count: shopInfo?.ratingCount || 0 })}</span>
                            </div>

                            <div className="shop-actions">
                                <button
                                    onClick={handleOpenShopChat}
                                    disabled={!product?.userId}
                                    className="shop-action-btn primary"
                                >
                                    {t("product.detail.chat")}
                                </button>
                                <button
                                    onClick={handleViewShop}
                                    disabled={!product?.shopId}
                                    className="shop-action-btn"
                                >
                                    {t("product.detail.viewShop")}
                                </button>
                            </div>
                        </div>

                        {/* Description */}
                        {product.description && (
                            <div className="product-description">
                                <h3 className="section-title">{t("product.detail.description")}</h3>
                                <p className="product-description-text">{product.description}</p>
                            </div>
                        )}

                        {/* Attributes */}
                        {product.attributes.length > 0 && (
                            <div className="product-attributes">
                                <h3 className="section-title">{t("product.detail.generalInfo")}</h3>
                                <div className="attributes-grid">
                                    {product.attributes.map((attr) => (
                                        <div key={attr.attributeId} className="attribute-row">
                                            <span className="attribute-label">{attr.attributeName}:</span>
                                            <span className="attribute-value">{attr.attributeValue}</span>
                                        </div>
                                    ))}
                                    <div className="attribute-row">
                                        <span className="attribute-label">{t("product.detail.warranty")}:</span>
                                        <span className="attribute-value">
                                            {product.warrantyType} - {product.warrantyPeriod}
                                        </span>
                                    </div>
                                    <div className="attribute-row">
                                        <span className="attribute-label">{t("product.detail.origin")}:</span>
                                        <span className="attribute-value">{product.originCountry}</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Classifications (phân loại) */}
                        {product.classifications.length > 0 && (
                            <div className="classifications-section">
                                {product.classifications.map((classification) => (
                                    <div key={classification.classificationId} className="classification-group">
                                        <h3 className="section-title">{classification.classificationName}</h3>
                                        <div className="classification-options">
                                            {classification.options.map((option: ClassificationOption) => {
                                                const optionVariants = product.variants.filter((variant) =>
                                                    variant.options.some((entry) => entry.option.optionId === option.optionId)
                                                );
                                                const promotedVariant = optionVariants.find((variant) => variant.onPromotion);
                                                const isPromoted = Boolean(promotedVariant);
                                                const isSelected = selectedOptions[classification.classificationId] === option.optionId;

                                                return (
                                                    <button
                                                        key={option.optionId}
                                                        onClick={() => setSelectedOptions({
                                                            ...selectedOptions,
                                                            [classification.classificationId]: option.optionId
                                                        })}
                                                        className={`option-button ${isSelected ? 'selected' : ''}`}
                                                    >
                                                        <span>{option.optionName}</span>
                                                        {isPromoted ? (
                                                            <span className="option-promotion-label">
                                                                {getPromotionLabel(promotedVariant?.promotionType)}
                                                            </span>
                                                        ) : null}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Variant Information */}
                        {selectedVariant && (
                            <div className="variant-info-card">
                                <h3 className="section-title">{t("product.detail.variantInfo")}</h3>
                                <div className="variant-detail-grid">
                                    {/* Variant Image */}
                                    <div className="variant-image-container">
                                        {selectedVariant.variantImage ? (
                                            <img src={selectedVariant.variantImage} alt="Variant" className="variant-image" />
                                        ) : (
                                            <span style={{ color: '#999', fontSize: '12px' }}>{t("product.detail.noImage")}</span>
                                        )}
                                    </div>

                                    {/* Variant Details */}
                                    <div className="variant-details">
                                        <div className="detail-group">
                                            <span className="detail-label">{t("product.detail.sku")}:</span>
                                            <p className="detail-value">{selectedVariant.sku}</p>
                                        </div>

                                        <div className="detail-group">
                                            <span className="detail-label">{t("product.detail.price")}:</span>
                                            <p className="variant-price">{formatCurrency(selectedVariant.price)}</p>
                                            {selectedVariant.onPromotion &&
                                            selectedVariant.originalPrice &&
                                            selectedVariant.originalPrice > selectedVariant.price ? (
                                                <div className="price-row">
                                                    <span className="original-price">
                                                        {formatCurrency(selectedVariant.originalPrice)}
                                                    </span>
                                                    <span className="discount-badge">
                                                        {getPromotionLabel(selectedVariant.promotionType)}
                                                    </span>
                                                </div>
                                            ) : null}
                                        </div>

                                        <div className="detail-group">
                                            <span className="detail-label">{t("product.detail.stock")}:</span>
                                            <div className="stock-badge">
                                                <span className={`stock-${selectedVariant.stockQuantity > 0 ? 'available' : 'unavailable'}`}>
                                                    {selectedVariant.stockQuantity > 0
                                                        ? t("product.detail.inStock", { count: selectedVariant.stockQuantity })
                                                        : t("product.detail.outOfStock")}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                        {/* Shipping Info */}
                        {product.shipping && (
                            <div className="shipping-info">
                                <h3 className="section-title">{t("product.detail.shipping")}</h3>
                                <div className="shipping-grid">
                                    <div className="attribute-row">
                                        <span className="attribute-label">{t("product.detail.weight")}:</span>
                                        <span className="attribute-value">{product.shipping.packageWeight}g</span>
                                    </div>
                                    <div className="attribute-row">
                                        <span className="attribute-label">{t("product.detail.dimensions")}:</span>
                                        <span className="attribute-value">
                                            {product.shipping.packageLength} x {product.shipping.packageWidth} x {product.shipping.packageHeight} cm
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}

                        <ProductReviewsSection productId={product.productId} />

                        {/* Bottom Buttons */}
                        <div className="product-actions">
                            <button className="action-btn">
                                <Heart size={16} />
                                {t("product.detail.favorite")}
                            </button>
                            <button className="action-btn">
                                <Share2 size={16} />
                                {t("product.detail.share")}
                            </button>
                        </div>

                        {/* Main Actions */}
                        <div className="main-actions">
                            <Button
                                onClick={handleAddToCart}
                                className="main-action-btn"
                            >
                                {t("product.detail.addToCart")}
                            </Button>
                            <Button
                                onClick={handleBuyNow}
                                className="main-action-btn"
                            >
                                {t("product.detail.buyNow")}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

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
