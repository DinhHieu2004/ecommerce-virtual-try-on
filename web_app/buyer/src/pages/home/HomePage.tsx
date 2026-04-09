import { useNavigate } from "react-router-dom";
import { Header } from "../../features/header/Header";
import { CategoryList } from "../../features/category/CategoryList";
import { FlashSale } from "../../features/flash-sale/FlashSale";
import { ProductGrid } from "../../features/product/ProductGrid";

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
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
            <Header />
            <div style={{ flex: 1, overflowY: 'auto' }}>
                <CategoryList />
                <FlashSale />
                <ProductGrid onProductClick={handleProductClick} />
            </div>
        </div>
    );
};
