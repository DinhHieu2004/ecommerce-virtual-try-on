import { Card } from "../../shared/ui/Card";
import "./CategoryList.css";
import { useEffect, useState } from "react";

type Category = {
    categoryId: string;
    categoryName: string;
    urlImage?: string | null;
};

export const CategoryList = () => {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                setLoading(true);
                setError(null);
                console.log("Fetching categories...");
                const res = await fetch(`http://localhost:8888/api/v1/product/categories`);
                console.log("Response status:", res.status);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                console.log("Categories data:", data);
                // API returns { code, result: [] }
                const cats = data.result && Array.isArray(data.result) ? data.result : [];
                console.log("Setting categories:", cats);
                setCategories(cats);
            } catch (err: any) {
                console.error("Error fetching categories:", err);
                setError(err.message || "Failed to load categories");
            } finally {
                setLoading(false);
            }
        };

        fetchCategories();
    }, []);

    if (loading) return (
        <section className="category-section">
            <h2 className="category-title">Danh mục nổi bật</h2>
            <div className="category-list">Đang tải...</div>
        </section>
    );

    if (error) return (
        <section className="category-section">
            <h2 className="category-title">Danh mục nổi bật</h2>
            <div className="category-list">Lỗi: {error}</div>
        </section>
    );

    return (
        <section className="category-section">
            <h2 className="category-title">Danh mục nổi bật</h2>
            <div className="category-list">
                {categories.map((c) => (
                    <Card key={c.categoryId || c.categoryName} className="category-item">
                        {c.urlImage ? (
                            <div style={{display:'flex',alignItems:'center',gap:8}}>
                                <img src={c.urlImage} alt={c.categoryName} style={{width:48,height:48,objectFit:'cover',borderRadius:8}} />
                                <span>{c.categoryName}</span>
                            </div>
                        ) : (
                            c.categoryName
                        )}
                    </Card>
                ))}
            </div>
        </section>
    );
};
