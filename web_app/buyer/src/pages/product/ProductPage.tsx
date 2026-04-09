import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, Heart, Share2 } from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { Header } from "../../features/header/Header";
import { fetchProductDetail } from "../../features/flash-sale/api/productApi";
import { cartApi } from "../../features/cart/api/cartApi";
import { saveOrderDraft } from "../../features/order/utils/orderDraft";
import { createProductOrderDraft } from "../../features/order/utils/draftFactory";
import type { ProductDetail, ClassificationOption, Variant, } from "../../features/flash-sale/types/index";
import type { CartItemAddRequest } from "../../features/cart/types/index";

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

const getVariantLabel = (variant: Variant) => {
    const labels = variant.options.map((entry) => entry.option.optionName).filter(Boolean);
    return labels.length > 0 ? labels.join(" / ") : variant.sku;
};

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
    useEffect(() => {
        const loadProduct = async () => {
            try {
                setLoading(true);
                setError(null);
                const data = await fetchProductDetail(effectiveProductId);
                setProduct(data);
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
            <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
                <Header />
                <header style={{
                    borderBottom: '1px solid #e5e7eb',
                    padding: '12px 16px',
                    position: 'sticky',
                    top: 0,
                    backgroundColor: '#fff',
                    zIndex: 100,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px'
                }}>
                    <button onClick={handleBack} style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '8px',
                        display: 'flex',
                        alignItems: 'center'
                    }}>
                        <ChevronLeft size={24} />
                    </button>
                    <span style={{ fontSize: '14px', fontWeight: '600' }}>Chi tiết sản phẩm</span>
                </header>
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                    Đang tải...
                </div>
            </div>
        );
    }

    if (error || !product) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
                <Header />
                <header style={{
                    borderBottom: '1px solid #e5e7eb',
                    padding: '12px 16px',
                    position: 'sticky',
                    top: 0,
                    backgroundColor: '#fff',
                    zIndex: 100,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px'
                }}>
                    <button onClick={handleBack} style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '8px',
                        display: 'flex',
                        alignItems: 'center'
                    }}>
                        <ChevronLeft size={24} />
                    </button>
                    <span style={{ fontSize: '14px', fontWeight: '600' }}>Chi tiết sản phẩm</span>
                </header>
                <div style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '24px',
                    color: '#991b1b',
                    backgroundColor: '#fee2e2'
                }}>
                    {error || 'Không tìm thấy sản phẩm'}
                </div>
            </div>
        );
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
            <Header />
            {/* Header */}
            <header style={{
                borderBottom: '1px solid #e5e7eb',
                padding: '12px 16px',
                position: 'sticky',
                top: 0,
                backgroundColor: '#fff',
                zIndex: 100,
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
            }}>
                <button onClick={handleBack} style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '8px',
                    display: 'flex',
                    alignItems: 'center'
                }}>
                    <ChevronLeft size={24} />
                </button>
                <span style={{ fontSize: '14px', fontWeight: '600' }}>Chi tiết sản phẩm</span>
            </header>

            {/* Content */}
            <div style={{ flex: 1, overflowY: 'auto' }}>
                <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0' }}>
                    {/* Product Images */}
                    <div style={{
                        backgroundColor: '#f3f4f6',
                        height: '500px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden'
                    }}>
                        {product.images.length > 0 ? (
                            <img
                                src={product.images[selectedImage]?.imageUrl}
                                alt={product.productName}
                                style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover'
                                }}
                            />
                        ) : (
                            <span style={{ color: '#999' }}>Không có hình ảnh</span>
                        )}
                    </div>

                    {/* Image Thumbnails */}
                    {product.images.length > 1 && (
                        <div style={{
                            display: 'flex',
                            gap: '8px',
                            padding: '12px 16px',
                            overflowX: 'auto',
                            borderBottom: '1px solid #e5e7eb'
                        }}>
                            {product.images.map((img, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => setSelectedImage(idx)}
                                    style={{
                                        width: '60px',
                                        height: '60px',
                                        borderRadius: '6px',
                                        border: selectedImage === idx ? '2px solid #000' : '1px solid #d1d5db',
                                        padding: '2px',
                                        cursor: 'pointer',
                                        overflow: 'hidden',
                                        flexShrink: 0
                                    }}
                                >
                                    <img
                                        src={img.imageUrl}
                                        alt=""
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Product Info */}
                    <div style={{ padding: '24px 16px' }}>
                        {/* Brand & Category */}
                        <div style={{ fontSize: '12px', color: '#999', marginBottom: '8px' }}>
                            {product.category.categoryName} • {product.brand.brandName}
                        </div>

                        {/* Title */}
                        <h1 style={{ fontSize: '18px', fontWeight: '600', margin: '0 0 12px 0', color: '#000' }}>
                            {product.productName}
                        </h1>

                        {product.variants.some((variant) => variant.onPromotion) ? (
                            <div
                                style={{
                                    marginBottom: '16px',
                                    padding: '12px 14px',
                                    borderRadius: '8px',
                                    backgroundColor: '#fff1f2',
                                    border: '1px solid #fecdd3',
                                    display: 'grid',
                                    gap: '8px'
                                }}
                            >
                                <div style={{ fontSize: '12px', fontWeight: '700', color: '#be123c', textTransform: 'uppercase' }}>
                                    Bien the dang co uu dai
                                </div>
                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                    {product.variants
                                        .filter((variant) => variant.onPromotion)
                                        .map((variant) => (
                                            <span
                                                key={variant.variantId}
                                                style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '6px',
                                                    padding: '6px 10px',
                                                    borderRadius: '999px',
                                                    backgroundColor: selectedVariant?.variantId === variant.variantId ? '#111827' : '#ffffff',
                                                    color: selectedVariant?.variantId === variant.variantId ? '#ffffff' : '#111827',
                                                    border: '1px solid #fda4af',
                                                    fontSize: '12px',
                                                    fontWeight: '600'
                                                }}
                                            >
                                                {getVariantLabel(variant)}
                                                <span style={{ color: selectedVariant?.variantId === variant.variantId ? '#fda4af' : '#be123c' }}>
                                                    {getPromotionLabel(variant.promotionType)}
                                                </span>
                                            </span>
                                        ))}
                                </div>
                            </div>
                        ) : null}

                        {/* Description */}
                        {product.description && (
                            <div style={{ marginBottom: '24px', paddingBottom: '24px', borderBottom: '1px solid #e5e7eb' }}>
                                <h3 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '8px' }}>
                                    Mô tả sản phẩm
                                </h3>
                                <p style={{ fontSize: '13px', color: '#666', lineHeight: '1.6' }}>
                                    {product.description}
                                </p>
                            </div>
                        )}

                        {/* Attributes */}
                        {product.attributes.length > 0 && (
                            <div style={{ marginBottom: '24px', paddingBottom: '24px', borderBottom: '1px solid #e5e7eb' }}>
                                <h3 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '12px' }}>
                                    Thông tin chung
                                </h3>
                                <div style={{ display: 'grid', gap: '8px', fontSize: '13px' }}>
                                    {product.attributes.map((attr) => (
                                        <div key={attr.attributeId} style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <span style={{ color: '#666' }}>{attr.attributeName}:</span>
                                            <span style={{ fontWeight: '500' }}>{attr.attributeValue}</span>
                                        </div>
                                    ))}
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ color: '#666' }}>Bảo hành:</span>
                                        <span style={{ fontWeight: '500' }}>{product.warrantyType} - {product.warrantyPeriod}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ color: '#666' }}>Nước sản xuất:</span>
                                        <span style={{ fontWeight: '500' }}>{product.originCountry}</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Classifications (phân loại) */}
                        {product.classifications.length > 0 && (
                            <div style={{ marginBottom: '24px' }}>
                                {product.classifications.map((classification) => (
                                    <div key={classification.classificationId} style={{ marginBottom: '16px' }}>
                                        <h3 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '12px' }}>
                                            {classification.classificationName}
                                        </h3>
                                        <div style={{
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
                                            gap: '8px'
                                        }}>
                                            {classification.options.map((option: ClassificationOption) => (
                                                (() => {
                                                    const optionVariants = product.variants.filter((variant) =>
                                                        variant.options.some((entry) => entry.option.optionId === option.optionId)
                                                    );
                                                    const promotedVariant = optionVariants.find((variant) => variant.onPromotion);
                                                    const isPromoted = Boolean(promotedVariant);

                                                    return (
                                                <button
                                                    key={option.optionId}
                                                    onClick={() => setSelectedOptions({
                                                        ...selectedOptions,
                                                        [classification.classificationId]: option.optionId
                                                    })}
                                                    style={{
                                                        padding: '10px 12px',
                                                        border: selectedOptions[classification.classificationId] === option.optionId
                                                            ? '2px solid #000'
                                                            : '1px solid #d1d5db',
                                                        borderRadius: '6px',
                                                        fontSize: '13px',
                                                        fontWeight: '500',
                                                        backgroundColor:
                                                            selectedOptions[classification.classificationId] === option.optionId
                                                                ? '#000'
                                                                : '#fff',
                                                        color:
                                                            selectedOptions[classification.classificationId] === option.optionId
                                                                ? '#fff'
                                                                : '#000',
                                                        cursor: 'pointer',
                                                        transition: 'all 0.2s'
                                                    }}
                                                >
                                                    <span>{option.optionName}</span>
                                                    {isPromoted ? (
                                                        <span style={{
                                                            display: 'block',
                                                            marginTop: '4px',
                                                            fontSize: '10px',
                                                            fontWeight: '700',
                                                            color: selectedOptions[classification.classificationId] === option.optionId ? '#fca5a5' : '#be123c',
                                                            textTransform: 'uppercase'
                                                        }}>
                                                            {getPromotionLabel(promotedVariant?.promotionType)}
                                                        </span>
                                                    ) : null}
                                                </button>
                                                    );
                                                })()
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Variant Information */}
                        {selectedVariant && (
                            <div style={{
                                marginBottom: '24px',
                                padding: '16px',
                                backgroundColor: '#f9fafb',
                                borderRadius: '8px',
                                border: '1px solid #e5e7eb'
                            }}>
                                <h3 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '12px', marginTop: 0 }}>
                                    Thông tin chi tiết
                                </h3>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '16px', alignItems: 'start' }}>
                                    {/* Variant Image */}
                                    <div style={{
                                        width: '100%',
                                        height: '120px',
                                        backgroundColor: '#fff',
                                        borderRadius: '6px',
                                        border: '1px solid #d1d5db',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        overflow: 'hidden'
                                    }}>
                                        {selectedVariant.variantImage ? (
                                            <img
                                                src={selectedVariant.variantImage}
                                                alt="Variant"
                                                style={{
                                                    width: '100%',
                                                    height: '100%',
                                                    objectFit: 'cover'
                                                }}
                                            />
                                        ) : (
                                            <span style={{ color: '#999', fontSize: '12px' }}>Không có ảnh</span>
                                        )}
                                    </div>

                                    {/* Variant Details */}
                                    <div style={{ display: 'grid', gap: '12px' }}>
                                        <div>
                                            <span style={{ fontSize: '12px', color: '#666' }}>Mã SKU:</span>
                                            <p style={{ margin: '4px 0 0 0', fontSize: '13px', fontWeight: '500' }}>
                                                {selectedVariant.sku}
                                            </p>
                                        </div>

                                        <div>
                                            <span style={{ fontSize: '12px', color: '#666' }}>Giá:</span>
                                            <p style={{
                                                margin: '4px 0 0 0',
                                                fontSize: '18px',
                                                fontWeight: '700',
                                                color: '#d97706'
                                            }}>
                                                {formatCurrency(selectedVariant.price)}
                                            </p>
                                            {selectedVariant.onPromotion &&
                                            selectedVariant.originalPrice &&
                                            selectedVariant.originalPrice > selectedVariant.price ? (
                                                <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                    <span style={{
                                                        fontSize: '13px',
                                                        color: '#9ca3af',
                                                        textDecoration: 'line-through'
                                                    }}>
                                                        {formatCurrency(selectedVariant.originalPrice)}
                                                    </span>
                                                    <span style={{
                                                        display: 'inline-flex',
                                                        padding: '2px 8px',
                                                        borderRadius: '999px',
                                                        backgroundColor: '#fee2e2',
                                                        color: '#b91c1c',
                                                        fontSize: '10px',
                                                        fontWeight: '700',
                                                        textTransform: 'uppercase',
                                                        letterSpacing: '0.04em'
                                                    }}>
                                                        {getPromotionLabel(selectedVariant.promotionType)}
                                                    </span>
                                                </div>
                                            ) : null}
                                        </div>

                                        <div>
                                            <span style={{ fontSize: '12px', color: '#666' }}>Kho hàng:</span>
                                            <div style={{
                                                margin: '4px 0 0 0',
                                                padding: '8px 12px',
                                                backgroundColor: '#fff',
                                                borderRadius: '4px',
                                                display: 'inline-block',
                                                border: '1px solid #e5e7eb'
                                            }}>
                                                <span style={{
                                                    fontSize: '13px',
                                                    fontWeight: '600',
                                                    color: selectedVariant.stockQuantity > 0 ? '#065f46' : '#991b1b'
                                                }}>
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
                            <div style={{ marginBottom: '24px', paddingBottom: '24px', borderBottom: '1px solid #e5e7eb' }}>
                                <h3 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '12px' }}>
                                    Thông tin vận chuyển
                                </h3>
                                <div style={{ display: 'grid', gap: '8px', fontSize: '13px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ color: '#666' }}>Trọng lượng:</span>
                                        <span style={{ fontWeight: '500' }}>{product.shipping.packageWeight}g</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ color: '#666' }}>Kích thước:</span>
                                        <span style={{ fontWeight: '500' }}>
                                            {product.shipping.packageLength} x {product.shipping.packageWidth} x {product.shipping.packageHeight} cm
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Bottom Buttons */}
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: '12px',
                            marginBottom: '24px'
                        }}>
                            <button style={{
                                padding: '12px',
                                border: '1px solid #e5e7eb',
                                borderRadius: '6px',
                                backgroundColor: '#fff',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                fontSize: '13px'
                            }}>
                                <Heart size={16} />
                                Yêu thích
                            </button>
                            <button style={{
                                padding: '12px',
                                border: '1px solid #e5e7eb',
                                borderRadius: '6px',
                                backgroundColor: '#fff',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                fontSize: '13px'
                            }}>
                                <Share2 size={16} />
                                Chia sẻ
                            </button>
                        </div>

                        <div style={
                            {
                                display: "flex",
                                gap: "12px"
                            }
                        }>
                            <Button
                                onClick={handleAddToCart}
                                style={{
                                    width: '100%',
                                    padding: '14px',
                                    backgroundColor: '#000',
                                    color: '#fff',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    cursor: 'pointer'
                                }}>
                                Thêm vào giỏ hàng
                            </Button>

                            <Button
                                onClick={handleBuyNow}
                                style={{
                                    width: '100%',
                                    padding: '14px',
                                    backgroundColor: '#000',
                                    color: '#fff',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    cursor: 'pointer'
                                }}>
                                Mua ngay
                            </Button>

                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
