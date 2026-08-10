import { useTranslation } from "react-i18next";

type Props = {
  name: string;
};

export function TranslationSample({ name }: Props) {
  const { t } = useTranslation();

  return (
    <section
      style={{
        display: "grid",
        gap: 10,
        padding: 20,
        borderRadius: 20,
        background: "#ffffff",
        border: "1px solid #eadfd4",
      }}
    >
      <p style={{ margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", color: "#a98c7c" }}>
        {t("sampleLabel")}
      </p>
      <h3 style={{ margin: 0, color: "#291913" }}>{t("welcome", { name })}</h3>
      <p style={{ margin: 0, color: "#6e5b50" }}>{t("sampleDescription")}</p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <span
          style={{
            display: "inline-flex",
            padding: "8px 12px",
            borderRadius: 999,
            background: "#fff2eb",
            color: "#cb5327",
            fontWeight: 700,
          }}
        >
          {t("login")}
        </span>
        <span
          style={{
            display: "inline-flex",
            padding: "8px 12px",
            borderRadius: 999,
            background: "#f4efe8",
            color: "#5c4538",
            fontWeight: 700,
          }}
        >
          {t("logout")}
        </span>
      </div>
    </section>
  );
}
