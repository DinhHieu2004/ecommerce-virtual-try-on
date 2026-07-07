import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Search, Menu, X } from "lucide-react";
import { UserMenu } from "../auth/components/UserMenu";
import { useAuth } from "../../context/AuthContext";
import { MiniCart } from "../cart/components/MiniCart";
import { Button } from "../../shared/ui/Button";
import { LanguageSwitcher } from "../../components/LanguageSwitcher";

export const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile, isAuthenticated, loading, logout } = useAuth();
  const { t, i18n } = useTranslation();
  const activeLanguage = i18n.language === "en" ? "en" : "vi";
  const [keyword, setKeyword] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!location.pathname.startsWith("/search")) return;
    const params = new URLSearchParams(location.search);
    setKeyword(params.get("keyword") || "");
  }, [location.pathname, location.search]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextKeyword = keyword.trim();
    navigate(nextKeyword ? `/search?keyword=${encodeURIComponent(nextKeyword)}` : "/search");
    setShowSearch(false);
  };

  const scrollToHomeSection = (sectionId: string) => {
    const scroll = () => document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });

    if (location.pathname === "/") {
      scroll();
      return;
    }

    navigate("/");
    window.setTimeout(scroll, 80);
  };

  const changeMobileLanguage = (language: "en" | "vi") => {
    void i18n.changeLanguage(language);
    localStorage.setItem("lang", language);
    setMobileMenuOpen(false);
  };

  if (location.pathname.startsWith("/auth")) return null;

  return (
    <header className="sticky top-0 z-50 w-full bg-[var(--bg)]/95 backdrop-blur-md border-b border-[var(--border)]">
      <div className="max-w-[1280px] mx-auto px-4 md:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 group cursor-pointer bg-transparent border-none p-0"
          >
            <span className="text-xl font-serif font-bold tracking-[0.15em] text-[var(--primary)] hover:text-[var(--accent)] transition-colors">
              ATELIER
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-8 text-xs uppercase font-bold tracking-widest text-[var(--text-muted)]">
            <button
              onClick={() => scrollToHomeSection("featured-shops")}
              className={`hover:text-[var(--primary)] transition-colors cursor-pointer bg-transparent border-none p-0 ${location.pathname === "/search" && !location.search ? "text-[var(--primary)] border-b border-[var(--primary)] pb-0.5" : ""}`}
            >
              {t("header.shop")}
            </button>
            <button
              onClick={() => scrollToHomeSection("story")}
              className="hover:text-[var(--primary)] transition-colors cursor-pointer bg-transparent border-none p-0"
            >
              {t("header.story", { defaultValue: "Story" })}
            </button>
            <button
              onClick={() => navigate("/search?keyword=ao")}
              className="hover:text-[var(--primary)] transition-colors cursor-pointer bg-transparent border-none p-0"
            >
              {t("header.clothing")}
            </button>
            <button
              onClick={() => navigate("/search?onPromotion=true")}
              className={`hover:text-[var(--primary)] transition-colors cursor-pointer bg-transparent border-none p-0 ${location.search.includes("onPromotion") ? "text-[var(--primary)] border-b border-[var(--primary)] pb-0.5" : ""}`}
            >
              {t("header.promotions")}
            </button>
            <button
              onClick={() => scrollToHomeSection("philosophy")}
              className="hover:text-[var(--primary)] transition-colors cursor-pointer bg-transparent border-none p-0"
            >
              {t("header.philosophy")}
            </button>
          </nav>

          <div className="flex items-center gap-3">
            <div className="relative flex items-center">
              {showSearch ? (
                <form onSubmit={submitSearch} className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center bg-[var(--surface-2)] border border-[var(--border-strong)] rounded-[4px] px-2 py-1 w-[200px] sm:w-[240px] z-20">
                  <input
                    className="w-full bg-transparent text-xs outline-none text-[var(--text)]"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder={t("header.searchPlaceholder")}
                    autoFocus
                  />
                  <button type="submit" className="text-[var(--text-muted)] hover:text-[var(--primary)] bg-transparent border-none cursor-pointer" aria-label={t("common.search")}>
                    <Search size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSearch(false)}
                    className="ml-1 text-[var(--text-soft)] hover:text-[var(--primary)] bg-transparent border-none cursor-pointer"
                    aria-label={t("common.close")}
                  >
                    <X size={14} />
                  </button>
                </form>
              ) : (
                <button
                  onClick={() => setShowSearch(true)}
                  className="p-2 text-[var(--text-muted)] hover:text-[var(--primary)] transition-colors cursor-pointer bg-transparent border-none"
                  aria-label={t("common.search")}
                >
                  <Search size={16} />
                </button>
              )}
            </div>

            <LanguageSwitcher />
            <MiniCart />
            <div className="w-[1px] h-4 bg-[var(--border)] mx-1 hidden md:block" />

            {!loading && (
              isAuthenticated ? (
                <UserMenu
                  userName={profile?.firstName ? `${profile.firstName} ${profile.lastName}` : profile?.username}
                  onLogout={logout}
                />
              ) : (
                <div className="hidden md:flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => navigate("/auth")} className="text-xs font-bold uppercase tracking-wider py-1.5 px-3">
                    {t("auth.login")}
                  </Button>
                  <Button variant="primary" size="sm" onClick={() => navigate("/auth?mode=register")} className="text-xs font-bold uppercase tracking-wider py-1.5 px-3 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--bg)]">
                    {t("auth.signup")}
                  </Button>
                </div>
              )
            )}

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-[var(--text-muted)] hover:bg-[var(--surface-2)] rounded-[4px] transition-colors cursor-pointer bg-transparent border-none"
              aria-label={mobileMenuOpen ? t("common.close") : t("common.openMenu", { defaultValue: "Open menu" })}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[var(--border)] py-4 flex flex-col gap-4 text-xs uppercase font-bold tracking-widest text-[var(--text-muted)] pb-6 bg-[var(--bg)]">
            <button onClick={() => { scrollToHomeSection("featured-shops"); setMobileMenuOpen(false); }} className="text-left py-1 px-2 hover:text-[var(--primary)] transition-colors bg-transparent border-none cursor-pointer font-bold uppercase tracking-widest">
              {t("header.shop")}
            </button>
            <button onClick={() => { scrollToHomeSection("story"); setMobileMenuOpen(false); }} className="text-left py-1 px-2 hover:text-[var(--primary)] transition-colors bg-transparent border-none cursor-pointer font-bold uppercase tracking-widest">
              {t("header.story", { defaultValue: "Story" })}
            </button>
            <button onClick={() => { navigate("/search?keyword=ao"); setMobileMenuOpen(false); }} className="text-left py-1 px-2 hover:text-[var(--primary)] transition-colors bg-transparent border-none cursor-pointer font-bold uppercase tracking-widest">
              {t("header.clothing")}
            </button>
            <button onClick={() => { navigate("/search?onPromotion=true"); setMobileMenuOpen(false); }} className="text-left py-1 px-2 hover:text-[var(--primary)] transition-colors bg-transparent border-none cursor-pointer font-bold uppercase tracking-widest">
              {t("header.promotions")}
            </button>
            <button onClick={() => { scrollToHomeSection("philosophy"); setMobileMenuOpen(false); }} className="text-left py-1 px-2 hover:text-[var(--primary)] transition-colors bg-transparent border-none cursor-pointer font-bold uppercase tracking-widest">
              {t("header.philosophy")}
            </button>
            <div className="flex items-center gap-2 px-2 border-t border-[var(--border)] pt-4">
              <span className="text-[10px] text-[var(--text-soft)] uppercase tracking-wider">{t("language.label")}:</span>
              <button
                onClick={() => changeMobileLanguage("vi")}
                className={`px-3 py-1 text-[10px] rounded-[2px] border-none ${activeLanguage === "vi" ? "bg-[var(--primary)] text-white" : "bg-[var(--surface-2)] text-[var(--text-muted)]"}`}
              >
                {t("language.vietnamese")}
              </button>
              <button
                onClick={() => changeMobileLanguage("en")}
                className={`px-3 py-1 text-[10px] rounded-[2px] border-none ${activeLanguage === "en" ? "bg-[var(--primary)] text-white" : "bg-[var(--surface-2)] text-[var(--text-muted)]"}`}
              >
                {t("language.english")}
              </button>
            </div>
            {!isAuthenticated && (
              <div className="flex gap-2 px-2 pt-2">
                <Button variant="ghost" size="sm" onClick={() => { navigate("/auth"); setMobileMenuOpen(false); }} className="flex-1 text-center py-2">
                  {t("auth.login")}
                </Button>
                <Button variant="primary" size="sm" onClick={() => { navigate("/auth?mode=register"); setMobileMenuOpen(false); }} className="flex-1 text-center py-2 bg-[var(--primary)] text-[var(--bg)]">
                  {t("auth.signup")}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
