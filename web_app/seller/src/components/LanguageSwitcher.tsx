import { useTranslation } from "react-i18next";

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();

  return (
    <div className="language-switcher">
      <span className="chip-label">{t("language")}:</span>
      <button
        type="button"
        onClick={() => void i18n.changeLanguage("vi")}
        disabled={i18n.language === "vi"}
        className={`lang-btn ${i18n.language === "vi" ? "active" : ""}`}
      >
        VI
      </button>
      <button
        type="button"
        onClick={() => void i18n.changeLanguage("en")}
        disabled={i18n.language === "en"}
        className={`lang-btn ${i18n.language === "en" ? "active" : ""}`}
      >
        EN
      </button>
    </div>
  );
}
