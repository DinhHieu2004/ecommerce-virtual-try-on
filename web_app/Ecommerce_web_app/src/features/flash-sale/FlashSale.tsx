import { Card } from "../../shared/ui/Card";
import { Button } from "../../shared/ui/Button";

export const FlashSale = () => (
    <section style={{
        maxWidth: '1280px',
        margin: '0 auto',
        padding: '24px 16px',
        borderBottom: '1px solid #e5e7eb'
    }}>
        <h2 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '16px' }}>Flash Sale</h2>

        <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '12px'
        }}>
            {[1, 2, 3, 4].map((i) => (
                <Card key={i} style={{ overflow: 'hidden' }}>
                    <div style={{ height: '120px', backgroundColor: '#f3f4f6' }} />
                    <div style={{ padding: '12px' }}>
                        <div style={{ fontSize: '13px', fontWeight: '500', color: '#000' }}>
                            Sản phẩm {i}
                        </div>
                        <div style={{ marginTop: '8px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <span style={{ fontWeight: '600', color: '#000' }}>₫299.000</span>
                            <span style={{ fontSize: '12px', color: '#999', textDecoration: 'line-through' }}>
                                ₫599.000
                            </span>
                        </div>
                        <Button style={{
                            width: '100%',
                            marginTop: '8px',
                            backgroundColor: '#000',
                            color: '#fff',
                            border: 'none',
                            padding: '8px 12px',
                            borderRadius: '6px',
                            fontSize: '13px',
                            cursor: 'pointer'
                        }}>
                            Mua ngay
                        </Button>
                    </div>
                </Card>
            ))}
        </div>
    </section>
);
