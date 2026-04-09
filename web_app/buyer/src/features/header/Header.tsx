import { useNavigate } from "react-router-dom";
import { UserMenu } from "../auth/components/UserMenu";
import { useAuth } from "../../context/AuthContext";
import { MiniCart } from "../cart/components/MiniCart";
import "./Header.css";

export const Header = () => {
  const navigate = useNavigate();
  const { profile, loading, logout } = useAuth();

  return (
    <header style={{
        borderBottom: '1px solid #e5e7eb',
        padding: '12px 16px',
        position: 'sticky',
        top: 0,
        backgroundColor: '#fff',
        zIndex: 100
    }}>
        <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            maxWidth: '1280px',
            margin: '0 auto'
        }}>
            {/* Logo */}
            <div 
              style={{ fontSize: '18px', fontWeight: '600', cursor: 'pointer' }} 
              onClick={() => navigate("/")}
            >
              ShopX
            </div>

            {/* Menu điều hướng */}
            <div style={{
                display: 'flex',
                gap: '24px',
                fontSize: '14px',
                color: '#666'
            }}>
                <span style={{ cursor: 'pointer' }}>Danh mục</span>
                <span style={{ cursor: 'pointer' }}>Flash Sale</span>
                <span style={{ cursor: 'pointer' }}>Xu hướng</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                <MiniCart />
                
              
                {!loading && (
                    profile ? (
                      <UserMenu 
                        userName={profile.firstName ? `${profile.firstName} ${profile.lastName}` : profile.username} 
                        onLogout={logout}
                      />
                    ) : (
                      <div className="auth-links" style={{ display: 'flex', gap: '12px' }}>
                          <button 
                            onClick={() => navigate("/auth?mode=register")} 
                            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '14px' }}
                          >
                            Đăng ký
                          </button>
                          <button 
                            onClick={() => navigate("/auth")} 
                            style={{ 
                              background: '#000', 
                              color: '#fff', 
                              padding: '6px 16px', 
                              borderRadius: '4px', 
                              border: 'none', 
                              cursor: 'pointer',
                              fontSize: '14px'
                            }}
                          >
                            Đăng nhập
                          </button>
                      </div>
                    )
                )}
            </div>
        </div>
    </header>
  );
};