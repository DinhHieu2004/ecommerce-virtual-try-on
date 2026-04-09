import { Card } from "../../shared/ui/Card";

const categories = [
    "Quần nam",
    "Áo nam",
    "Quần âu",
    "Váy",
    "Phụ kiện",
    "Áo nữ",
];

export const CategoryList = () => (
    <section style={{
        maxWidth: '1280px',
        margin: '0 auto',
        padding: '24px 16px',
        borderBottom: '1px solid #e5e7eb'
    }}>
        <h2 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '16px' }}>Danh mục nổi bật</h2>
        <div style={{
            display: 'flex',
            gap: '12px',
            overflowX: 'auto',
            paddingBottom: '8px'
        }}>
            {categories.map((c) => (
                <Card
                    key={c}
                    style={{
                        padding: '12px 16px',
                        textAlign: 'center',
                        cursor: 'pointer',
                        fontSize: '12px',
                        color: '#666',
                        minWidth: '100px',
                        whiteSpace: 'nowrap'
                    }}
                >
                    {c}
                </Card>
            ))}
        </div>
    </section>
);