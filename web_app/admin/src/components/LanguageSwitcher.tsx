import { useTranslation } from "react-i18next";

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const currentLanguage = i18n.resolvedLanguage === "en" ? "en" : "vi";

  const changeLanguage = (language: "en" | "vi") => {
    if (currentLanguage !== language) {
      void i18n.changeLanguage(language);
    }
  };

  return (
    <div className="admin-language-switcher" aria-label={t("common.language")}>
      {(["vi", "en"] as const).map((language) => (
        <button
          key={language}
          type="button"
          className={currentLanguage === language ? "active" : ""}
          onClick={() => changeLanguage(language)}
        >
          {language.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
