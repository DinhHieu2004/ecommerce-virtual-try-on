import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card } from "../../shared/ui/Card";
import { LayoutGrid } from "lucide-react";

type Category = {
    categoryId: string;
    categoryName: string;
    urlImage?: string | null;
};

export const CategoryList = () => {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                setLoading(true);
                setError(null);
                const res = await fetch(`http://localhost:8888/api/v1/product/categories`);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                const cats = data.result && Array.isArray(data.result) ? data.result : [];
                setCategories(cats);
            } catch (err: any) {
                setError(err.message || t("categories.loadError"));
            } finally {
                setLoading(false);
            }
        };

        void fetchCategories();
    }, []);

    if (loading) return (
        <section className="animate-pulse py-4">
            <div className="h-5 w-36 bg-[var(--surface-2)] rounded mb-4" />
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
                {[1, 2, 3, 4, 5, 6].map(i => (
                    <div key={i} className="h-20 bg-[var(--surface-2)] rounded-[var(--radius-lg)]" />
                ))}
            </div>
        </section>
    );

    if (error || categories.length === 0) return null;

    return (
        <section className="py-4">
            <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-[var(--accent)]/10 rounded text-[var(--accent)]">
                    <LayoutGrid size={15} />
                </div>
                <h2 className="text-sm font-semibold text-[var(--text)] tracking-tight">
                    {t("categories.popular")}
                </h2>
            </div>
            
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-4">
                {categories.map((c) => (
                    <Card 
                        key={c.categoryId || c.categoryName} 
                        hoverable 
                        className="p-3.5 flex flex-col items-center justify-center gap-2 text-center group"
                        onClick={() => navigate(`/search?category=${encodeURIComponent(c.categoryName)}`)}
                    >
                        {c.urlImage ? (
                            <div className="w-12 h-12 rounded-[var(--radius-md)] overflow-hidden bg-[var(--surface-2)] group-hover:scale-105 transition-transform duration-300">
                                <img 
                                    src={c.urlImage} 
                                    alt={c.categoryName} 
                                    className="w-full h-full object-cover select-none" 
                                    loading="lazy"
                                />
                            </div>
                        ) : (
                            <div className="w-12 h-12 rounded-[var(--radius-md)] bg-[var(--surface-2)] flex items-center justify-center text-[var(--text-soft)]">
                                <LayoutGrid size={18} />
                            </div>
                        )}
                        <span className="text-xs font-medium text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors line-clamp-1">
                            {c.categoryName}
                        </span>
                    </Card>
                ))}
            </div>
        </section>
    );
};
