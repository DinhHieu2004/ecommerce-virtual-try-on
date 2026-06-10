import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSellerPortal } from "../../context/SellerPortalContext";
import "./CreateShopPage.css";

export function CreateShopPage() {
  const { t } = useTranslation();
  const { createShop, logout } = useSellerPortal();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await createShop({ name, description, location });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t("onboarding.createFailed"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="create-shop-shell">
      <section className="create-shop-copy">
        <p className="section-kicker">{t("onboarding.kicker")}</p>
        <h1>{t("onboarding.title")}</h1>
        <p>{t("onboarding.description")}</p>
        <button className="secondary-action" onClick={logout}>
          {t("logout")}
        </button>
      </section>

      <section className="create-shop-card">
        <div className="card-heading">
          <h2>{t("onboarding.cardTitle")}</h2>
          <p>{t("onboarding.cardDescription")}</p>
        </div>

        <form className="create-shop-form" onSubmit={handleSubmit}>
          <label>
            <span>{t("onboarding.shopName")}</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={t("onboarding.shopNamePlaceholder")}
              required
            />
          </label>

          <label>
            <span>{t("onboarding.shortDescription")}</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={t("onboarding.shortDescriptionPlaceholder")}
              rows={5}
            />
          </label>

          <label>
            <span>{t("onboarding.location")}</span>
            <input
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder={t("onboarding.locationPlaceholder")}
            />
          </label>

          {error ? <p className="form-error">{error}</p> : null}

          <button type="submit" className="primary-action" disabled={submitting}>
            {submitting ? t("onboarding.creating") : t("onboarding.submit")}
          </button>
        </form>
      </section>
    </div>
  );
}
