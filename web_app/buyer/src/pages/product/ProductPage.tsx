import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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

const getPromotionLabel = (promotionType?: string | null) => {
    return promotionType === "FLASH_SALE" ? "Flash Sale" : "Sale";
};

const formatRating = (value?: number | null) => (value && value > 0 ? value.toFixed(1) : "0.0");

export const ProductPage = ({ productId = "1", onBack }: ProductPageProps) => {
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
            alert('Vui lòng chọn phân loại sản phẩm');
            return;
        }

        const cartItem: CartItemAddRequest = {
            productId: product.productId,
            variantId: selectedVariant.variantId,
            quantity: 1
        };

        try {
            await cartApi.addItemToCart(cartItem);
            alert('Thêm vào giỏ hàng thành công!');
        } catch (error) {
            alert('Lỗi khi thêm vào giỏ hàng: ' + (error instanceof Error ? error.message : 'Unknown error'));
        }
    };
    const handleBuyNow = () => {
        if (!product || !selectedVariant) {
            alert('Vui lòng chọn phân loại sản phẩm');
            return;
        }

        if (selectedVariant.stockQuantity <= 0) {
            alert('Sản phẩm này hiện đang hết hàng');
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
            alert("Sản phẩm cần có loại thử đồ và ảnh thumbnail để thử đồ.");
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
        console.log("--- Các Option ID đang được chọn ---");
        console.log("Dạng Object:", selectedOptions);
        console.log("Dạng Mảng (Gom lại):", selectedIds);
        
        // Tìm variant phù hợp
        const matchingVariant = findMatchingVariant(selectedOptions);
        setSelectedVariant(matchingVariant);
        console.log("Variant được chọn:", matchingVariant);
    }, [selectedOptions, product]);

    if (loading) {
        return (
            <div className="product-page-container">
                <Header />
                <header className="product-header">
                    <button className="product-header-btn" onClick={handleBack}>
                        <ChevronLeft size={24} />
                    </button>
                    <span style={{ fontSize: '14px', fontWeight: '600' }}>Chi tiết sản phẩm</span>
                </header>
                <div className="product-loading">
                    Đang tải...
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
                    <span style={{ fontSize: '14px', fontWeight: '600' }}>Chi tiết sản phẩm</span>
                </header>
                <div className="product-error">
                    {error || 'Không tìm thấy sản phẩm'}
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
                <span style={{ fontSize: '14px', fontWeight: '600' }}>Chi tiết sản phẩm</span>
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
                            <span className="product-image-placeholder">Không có hình ảnh</span>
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
                                <div className="try-on-cta__eyebrow">AI Virtual Try-On</div>
                                <h3 className="try-on-cta__title">Thử đồ trên ảnh của bạn</h3>
                                <p className="try-on-cta__description">
                                    Chọn một ảnh cá nhân, hệ thống sẽ ghép sản phẩm lên ảnh thật của bạn.
                                </p>
                            </div>
                            <Button
                                onClick={handleOpenTryOn}
                                className="try-on-cta__button"
                                style={{ backgroundColor: "#111827", color: "#fff" }}
                            >
                                Thử đồ AI
                            </Button>
                        </div>
                    ) : null}

                    {/* Product Info */}
                    <div className="product-info">
                        {/* Brand & Category */}
                        <div className="product-category">
                            <span>{product.category?.categoryName || "Danh mục"}</span>
                            <span>•</span>
                            <span>{product.brand?.brandName || "Chưa có thương hiệu"}</span>
                        </div>

                        {/* Title */}
                        <h1 className="product-title">{product.productName}</h1>

                        <div className="product-brand-row">
                            <span className="product-brand-label">Thương hiệu</span>
                            <span className="product-brand-value">
                                {product.brand?.brandName || "Chưa có thương hiệu"}
                            </span>
                        </div>

                        <div className="product-rating-card">
                            <div>
                                <div className="product-rating-label">Đánh giá sản phẩm</div>
                                <div className="product-rating-score">
                                    <strong>{formatRating(product.ratingAverage)}</strong>
                                    <span>/5</span>
                                </div>
                                <div className="product-rating-count">
                                    {product.ratingCount || 0} lượt đánh giá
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
                                    <div className="shop-label">Thông tin shop</div>
                                    <div className="shop-name">{shopInfo?.name || 'Đang tải shop...'}</div>
                                    <div className="shop-description">
                                        {shopInfo?.description || 'Nơi bán và mô tả cho sản phẩm này.'}
                                    </div>
                                </div>
                            </div>

                            <div className="shop-rating-mini">
                                <strong>{formatRating(shopInfo?.ratingAverage)}</strong>
                                <span>/5</span>
                                <span>·</span>
                                <span>{shopInfo?.ratingCount || 0} đánh giá shop</span>
                            </div>

                            <div className="shop-actions">
                                <button
                                    onClick={handleOpenShopChat}
                                    disabled={!product?.userId}
                                    className="shop-action-btn primary"
                                >
                                    Chat với shop
                                </button>
                                <button
                                    onClick={handleViewShop}
                                    disabled={!product?.shopId}
                                    className="shop-action-btn"
                                >
                                    Xem shop
                                </button>
                            </div>
                        </div>

                        {/* Description */}
                        {product.description && (
                            <div className="product-description">
                                <h3 className="section-title">Mô tả sản phẩm</h3>
                                <p className="product-description-text">{product.description}</p>
                            </div>
                        )}

                        {/* Attributes */}
                        {product.attributes.length > 0 && (
                            <div className="product-attributes">
                                <h3 className="section-title">Thông tin chung</h3>
                                <div className="attributes-grid">
                                    {product.attributes.map((attr) => (
                                        <div key={attr.attributeId} className="attribute-row">
                                            <span className="attribute-label">{attr.attributeName}:</span>
                                            <span className="attribute-value">{attr.attributeValue}</span>
                                        </div>
                                    ))}
                                    <div className="attribute-row">
                                        <span className="attribute-label">Bảo hành:</span>
                                        <span className="attribute-value">
                                            {product.warrantyType} - {product.warrantyPeriod}
                                        </span>
                                    </div>
                                    <div className="attribute-row">
                                        <span className="attribute-label">Nước sản xuất:</span>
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
                                <h3 className="section-title">Thông tin chi tiết</h3>
                                <div className="variant-detail-grid">
                                    {/* Variant Image */}
                                    <div className="variant-image-container">
                                        {selectedVariant.variantImage ? (
                                            <img src={selectedVariant.variantImage} alt="Variant" className="variant-image" />
                                        ) : (
                                            <span style={{ color: '#999', fontSize: '12px' }}>Không có ảnh</span>
                                        )}
                                    </div>

                                    {/* Variant Details */}
                                    <div className="variant-details">
                                        <div className="detail-group">
                                            <span className="detail-label">Mã SKU:</span>
                                            <p className="detail-value">{selectedVariant.sku}</p>
                                        </div>

                                        <div className="detail-group">
                                            <span className="detail-label">Giá:</span>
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
                                            <span className="detail-label">Kho hàng:</span>
                                            <div className="stock-badge">
                                                <span className={`stock-${selectedVariant.stockQuantity > 0 ? 'available' : 'unavailable'}`}>
                                                    {selectedVariant.stockQuantity > 0
                                                        ? `${selectedVariant.stockQuantity} sản phẩm có sẵn`
                                                        : 'Hết hàng'}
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
                                <h3 className="section-title">Thông tin vận chuyển</h3>
                                <div className="shipping-grid">
                                    <div className="attribute-row">
                                        <span className="attribute-label">Trọng lượng:</span>
                                        <span className="attribute-value">{product.shipping.packageWeight}g</span>
                                    </div>
                                    <div className="attribute-row">
                                        <span className="attribute-label">Kích thước:</span>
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
                                Yêu thích
                            </button>
                            <button className="action-btn">
                                <Share2 size={16} />
                                Chia sẻ
                            </button>
                        </div>

                        {/* Main Actions */}
                        <div className="main-actions">
                            <Button
                                onClick={handleAddToCart}
                                className="main-action-btn"
                            >
                                Thêm vào giỏ hàng
                            </Button>
                            <Button
                                onClick={handleBuyNow}
                                className="main-action-btn"
                            >
                                Mua ngay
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
