import { useNavigate } from "react-router-dom";
import { Header } from "../../features/header/Header";
import { CategoryList } from "../../features/category/CategoryList";
import { FlashSale } from "../../features/flash-sale/FlashSale";
import { ProductGrid } from "../../features/product/ProductGrid";
import { HomeBannerCarousel } from "../../features/notifications/HomeBannerCarousel";
import "./HomePage.css";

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
        <div className="home-page">
            <Header />
            <div className="home-page-content">
                <HomeBannerCarousel />
                <CategoryList />
                <FlashSale />
                <ProductGrid onProductClick={handleProductClick} />
            </div>
        </div>
    );
};
