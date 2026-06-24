import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Search, ShoppingCart, Menu } from "lucide-react";
import { UserMenu } from "../auth/components/UserMenu";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { MiniCart } from "../cart/components/MiniCart";
import { Button } from "../../shared/ui/Button";

export const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const { profile, loading, logout } = useAuth();
  const { language, setLanguage } = useLanguage();
  const [keyword, setKeyword] = useState("");

  useEffect(() => {
    if (!location.pathname.startsWith("/search")) {
      return;
    }
    const params = new URLSearchParams(location.search);
    setKeyword(params.get("keyword") || "");
  }, [location.pathname, location.search]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextKeyword = keyword.trim();
    navigate(nextKeyword ? `/search?keyword=${encodeURIComponent(nextKeyword)}` : "/search");
  };

  if (location.pathname.startsWith("/auth")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 w-full bg-white/90 backdrop-blur-md border-b border-[var(--border)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4 sm:gap-8">
          
          {/* Logo */}
          <button 
            onClick={() => navigate("/")} 
            className="flex items-center gap-2 group cursor-pointer"
          >
            <div className="w-9 h-9 bg-[var(--primary)] rounded-md flex items-center justify-center text-white shadow-sm group-hover:scale-[1.02] transition-transform">
              <ShoppingCart size={18} strokeWidth={2.5} />
            </div>
            <span className="text-lg font-bold tracking-tight text-[var(--text)] hidden sm:block">
              Shop<span className="text-[var(--accent)]">X</span>
            </span>
          </button>

          {/* Search Bar - Desktop */}
          <div className="flex-1 max-w-xl hidden md:block">
            <form onSubmit={submitSearch} className="relative group">
              <input
                className="w-full h-9 pl-10 pr-4 bg-[var(--surface-2)] border border-transparent rounded-md text-xs focus:bg-white focus:border-[var(--border-strong)] focus:ring-2 focus:ring-[var(--accent)]/5 transition-all"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder={t("products.search")}
              />
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-soft)] group-focus-within:text-[var(--text)] transition-colors" size={15} />
              <button type="submit" className="hidden" />
            </form>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-4">
            
            {/* Language Switcher */}
            <div className="hidden lg:flex items-center bg-[var(--surface-2)] p-0.5 rounded-md border border-[var(--border)]">
              <button
                onClick={() => setLanguage("vi")}
                className={`px-2.5 py-1 text-[10px] font-semibold rounded-sm transition-all ${language === 'vi' ? 'bg-white text-[var(--text)] shadow-sm' : 'text-[var(--text-soft)] hover:text-[var(--text)]'}`}
              >
                VI
              </button>
              <button
                onClick={() => setLanguage("en")}
                className={`px-2.5 py-1 text-[10px] font-semibold rounded-sm transition-all ${language === 'en' ? 'bg-white text-[var(--text)] shadow-sm' : 'text-[var(--text-soft)] hover:text-[var(--text)]'}`}
              >
                EN
              </button>
            </div>

            <MiniCart />

            <div className="w-[1px] h-5 bg-[var(--border)] mx-1 hidden sm:block" />

            {!loading && (
              profile ? (
                <UserMenu
                  userName={profile.firstName ? `${profile.firstName} ${profile.lastName}` : profile.username}
                  onLogout={logout}
                />
              ) : (
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => navigate("/auth")} className="hidden sm:flex">
                    {t("header.login")}
                  </Button>
                  <Button variant="primary" size="sm" onClick={() => navigate("/auth?mode=register")}>
                    {t("header.signup")}
                  </Button>
                </div>
              )
            )}
            
            {/* Mobile Menu Toggle */}
            <button className="md:hidden p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-2)] rounded-md transition-colors">
              <Menu size={20} />
            </button>
          </div>
        </div>
        
        {/* Mobile Search Bar */}
        <div className="pb-3 md:hidden">
          <form onSubmit={submitSearch} className="relative">
            <input
              className="w-full h-9 pl-9 pr-4 bg-[var(--surface-2)] border border-transparent rounded-md text-xs focus:bg-white focus:border-[var(--border-strong)] transition-all"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder={t("products.search")}
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-soft)]" size={14} />
          </form>
        </div>
      </div>
    </header>
  );
};
