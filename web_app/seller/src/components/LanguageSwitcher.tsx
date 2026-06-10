import { useTranslation } from "react-i18next";

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        padding: "10px 12px",
        borderRadius: 14,
        background: "#fff6ef",
        border: "1px solid #eadfd4",
      }}
    >
      <span style={{ fontSize: 12, fontWeight: 600, color: "#7a6255" }}>{t("language")}:</span>
      <button
        type="button"
        onClick={() => void i18n.changeLanguage("vi")}
        disabled={i18n.language === "vi"}
        style={{
          border: "1px solid #d7c8bc",
          background: i18n.language === "vi" ? "#cb5327" : "#fff",
          color: i18n.language === "vi" ? "#fff" : "#5c4538",
          borderRadius: 10,
          padding: "6px 10px",
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        VI
      </button>
      <button
        type="button"
        onClick={() => void i18n.changeLanguage("en")}
        disabled={i18n.language === "en"}
        style={{
          border: "1px solid #d7c8bc",
          background: i18n.language === "en" ? "#cb5327" : "#fff",
          color: i18n.language === "en" ? "#fff" : "#5c4538",
          borderRadius: 10,
          padding: "6px 10px",
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        EN
      </button>
    </div>
  );
}
