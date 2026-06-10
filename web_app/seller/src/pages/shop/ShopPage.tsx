import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSellerPortal } from "../../context/SellerPortalContext";
import "./ShopPage.css";

export const ShopPage = () => {
  const { t } = useTranslation();
  const { shop, updateShop, updateShopAvatar, deleteShop } = useSellerPortal();
  const [name, setName] = useState(shop?.name ?? "");
  const [description, setDescription] = useState(shop?.description ?? "");
  const [location, setLocation] = useState(shop?.location ?? "");
  const [savingInfo, setSavingInfo] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setName(shop?.name ?? "");
    setDescription(shop?.description ?? "");
    setLocation(shop?.location ?? "");
  }, [shop?.description, shop?.location, shop?.name]);

  const createdAt = shop?.createdAt ? new Date(shop.createdAt).toLocaleString("vi-VN") : "--";
  const updatedAt = shop?.updatedAt ? new Date(shop.updatedAt).toLocaleString("vi-VN") : "--";
  const shopInitial = shop?.name?.charAt(0).toUpperCase() || "S";

  const handleSaveInfo = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingInfo(true);
    setMessage(null);
    setError(null);

    try {
      await updateShop({ name, description, location });
      setMessage(t("shop.updateSuccess"));
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t("shop.updateError"));
    } finally {
      setSavingInfo(false);
    }
  };

  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setSavingAvatar(true);
    setMessage(null);
    setError(null);

    try {
      await updateShopAvatar(file);
      setMessage(t("shop.avatarSuccess"));
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : t("shop.avatarError"));
    } finally {
      setSavingAvatar(false);
      event.target.value = "";
    }
  };

  const handleDeleteShop = async () => {
    const confirmed = window.confirm(t("shop.deleteConfirm"));
    if (!confirmed) return;

    setDeleting(true);
    setMessage(null);
    setError(null);

    try {
      await deleteShop();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : t("shop.deleteError"));
      setDeleting(false);
    }
  };

  return (
    <div className="shop-page">
      <div className="page-header">
        <div>
          <h1>{t("shop.title")}</h1>
          <p>{t("shop.subtitle")}</p>
        </div>
      </div>

      {message ? <div className="notice success">{message}</div> : null}
      {error ? <div className="notice error">{error}</div> : null}

      <div className="info-section">
        <div className="shop-header-card">
          <div className="shop-avatar-block">
            <div className="shop-avatar-large">
              {shop?.avatar ? <img src={shop.avatar} alt={shop.name} /> : shopInitial}
            </div>
            <label className="avatar-upload-btn">
              {savingAvatar ? t("shop.avatarUploading") : t("shop.avatarChange")}
              <input type="file" accept="image/*" onChange={handleAvatarChange} disabled={savingAvatar} />
            </label>
          </div>

          <div className="shop-header-info">
            <div className="shop-title">
              <h2>{shop?.name}</h2>
              <span className="verified-badge">{shop?.status}</span>
            </div>
            <div className="shop-stats-row">
              <div className="stat-item">
                <span className="stat-icon">{t("common.id")}</span>
                <span className="stat-text">{shop?.shopId}</span>
              </div>
              <div className="stat-item">
                <span className="stat-icon">{t("common.owner")}</span>
                <span className="stat-text">{shop?.ownerId}</span>
              </div>
              <div className="stat-item">
                <span className="stat-icon">{t("shop.location")}</span>
                <span className="stat-text">{shop?.location || t("common.notAvailable")}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="metrics-grid">
          <div className="metric-card">
            <p className="metric-label">{t("shop.createdAt")}</p>
            <p className="metric-value small">{createdAt}</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">{t("shop.updatedAt")}</p>
            <p className="metric-value small">{updatedAt}</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">{t("common.status")}</p>
            <p className="metric-value">{shop?.status}</p>
          </div>
          <div className="metric-card">
            <p className="metric-label">{t("shop.avatar")}</p>
            <p className="metric-value">{shop?.avatar ? t("shop.avatarReady") : t("shop.avatarEmpty")}</p>
          </div>
        </div>
      </div>

      <div className="shop-content-grid">
        <section className="panel-card">
          <div className="panel-heading">
            <h3>{t("shop.updateInfoTitle")}</h3>
            <p>{t("shop.updateInfoDescription")}</p>
          </div>

          <form className="shop-form" onSubmit={handleSaveInfo}>
            <label>
              <span>{t("shop.name")}</span>
              <input value={name} onChange={(event) => setName(event.target.value)} required />
            </label>

            <label>
              <span>{t("shop.description")}</span>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={6}
                placeholder={t("shop.descriptionPlaceholder")}
              />
            </label>

            <label>
              <span>{t("shop.location")}</span>
              <input
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder={t("shop.locationPlaceholder")}
              />
            </label>

            <button type="submit" className="primary-action" disabled={savingInfo}>
              {savingInfo ? t("shop.saving") : t("shop.save")}
            </button>
          </form>
        </section>

        <section className="panel-card danger-panel">
          <div className="panel-heading">
            <h3>{t("shop.deleteTitle")}</h3>
            <p>{t("shop.deleteDescription")}</p>
          </div>

          <div className="danger-copy">
            <p>{t("shop.deleteWarning")}</p>
            <button className="danger-action" onClick={handleDeleteShop} disabled={deleting}>
              {deleting ? t("shop.deleting") : t("shop.delete")}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
