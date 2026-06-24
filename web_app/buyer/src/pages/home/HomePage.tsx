import { useNavigate } from "react-router-dom";
import { Header } from "../../features/header/Header";
import { CategoryList } from "../../features/category/CategoryList";
import { FlashSale } from "../../features/flash-sale/FlashSale";
import { ProductGrid } from "../../features/product/ProductGrid";
import { FollowedProducts } from "../../features/product/FollowedProducts";
import { HomeBannerCarousel } from "../../features/notifications/HomeBannerCarousel";

interface HomePageProps {
    onProductClick?: (productId: string) => void;
}

export const HomePage = ({ onProductClick }: HomePageProps) => {
    const navigate = useNavigate();

    const handleProductClick = (productId: string) => {
        onProductClick?.(productId);
        navigate(`/product/${productId}`);
    };

    return (
        <div className="flex flex-col min-h-screen bg-[var(--bg)]">
            <Header />
            
            <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-8 sm:space-y-12">
                {/* Hero / Banners */}
                <HomeBannerCarousel />

                {/* Categories */}
                <CategoryList />

                {/* Highlight Sections */}
                <div className="space-y-8 sm:space-y-12">
                    <FlashSale />
                    
                    <div className="relative py-2">
                        <div className="absolute inset-0 flex items-center" aria-hidden="true">
                            <div className="w-full border-t border-[var(--border)]"></div>
                        </div>
                        <div className="relative flex justify-center">
                            <span className="bg-[var(--bg)] px-4 text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-[0.25em]">
                                Explore Our Collection
                            </span>
                        </div>
                    </div>

                    <ProductGrid onProductClick={handleProductClick} />
                    
                    <FollowedProducts />
                </div>
            </main>

            {/* Footer */}
            <footer className="mt-auto border-t border-[var(--border)] bg-white py-8">
                <div className="max-w-7xl mx-auto px-4 text-center">
                    <p className="text-xs text-[var(--text-soft)] font-medium">
                        &copy; 2026 ShopX E-commerce. Built for excellence.
                    </p>
                </div>
            </footer>
        </div>
    );
};
