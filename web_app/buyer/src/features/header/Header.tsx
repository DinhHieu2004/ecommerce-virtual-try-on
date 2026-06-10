import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { UserMenu } from "../auth/components/UserMenu";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { MiniCart } from "../cart/components/MiniCart";
import "./Header.css";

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
    <header className="buyer-header">
      <div className="buyer-header__inner">
        <button className="buyer-brand" onClick={() => navigate("/")}>
          ShopX
        </button>

        <div className="buyer-header__center">
          <nav className="buyer-header__nav" aria-label="Primary">
            <button type="button">{t("header.categories")}</button>
            <button type="button">{t("header.flashSale")}</button>
            <button type="button">{t("header.trending")}</button>
            <button type="button" onClick={() => navigate("/complaints")}>
              Khiếu nại
            </button>
          </nav>

          <form className="buyer-header__search" onSubmit={submitSearch}>
            <input
              className="buyer-header__search-input"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder={t("products.search")}
              aria-label={t("common.search")}
            />
            <button className="buyer-header__search-button" type="submit">
              {t("common.search")}
            </button>
          </form>
        </div>

        <div className="buyer-header__actions">
          <MiniCart />

          <div className="language-toggle" aria-label="Language switcher">
            <button type="button" onClick={() => setLanguage("en")} className={language === "en" ? "active" : ""}>
              EN
            </button>
            <button type="button" onClick={() => setLanguage("vi")} className={language === "vi" ? "active" : ""}>
              VI
            </button>
          </div>

          {!loading ? (
            profile ? (
              <UserMenu
                userName={profile.firstName ? `${profile.firstName} ${profile.lastName}` : profile.username}
                onLogout={logout}
              />
            ) : (
              <div className="auth-links">
                <button type="button" onClick={() => navigate("/auth?mode=register")}>
                  {t("header.signup")}
                </button>
                <button type="button" className="buyer-header__login" onClick={() => navigate("/auth")}>
                  {t("header.login")}
                </button>
              </div>
            )
          ) : null}
        </div>
      </div>
    </header>
  );
};
