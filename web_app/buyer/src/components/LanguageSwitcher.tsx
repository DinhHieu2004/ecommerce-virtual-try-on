import { useTranslation } from "react-i18next";

const languages = ["vi", "en"] as const;

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const activeLanguage = i18n.language === "en" ? "en" : "vi";

  const changeLanguage = (language: "en" | "vi") => {
    void i18n.changeLanguage(language);
    localStorage.setItem("lang", language);
  };

  return (
    <div
      className="hidden sm:flex items-center text-[10px] font-bold border border-[var(--border)] rounded-[4px] overflow-hidden bg-[var(--surface-2)] p-0.5"
      aria-label={t("language.label")}
    >
      {languages.map((language) => (
        <button
          key={language}
          type="button"
          onClick={() => changeLanguage(language)}
          className={`px-2 py-0.5 rounded-[2px] transition-all cursor-pointer border-none ${
            activeLanguage === language
              ? "bg-[var(--bg)] text-[var(--primary)] shadow-sm"
              : "text-[var(--text-soft)] hover:text-[var(--text)] bg-transparent"
          }`}
        >
          {t(language === "en" ? "language.english" : "language.vietnamese")}
        </button>
      ))}
    </div>
  );
}
