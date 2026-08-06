import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { shopApi, type ShopResponse, type ShopStatus } from "../../features/shops/api";

const STATUS_OPTIONS: ShopStatus[] = ["PENDING", "ACTIVE", "BLOCKED"];

export function ShopsPage() {
  const { t } = useTranslation();
  const [shops, setShops] = useState<ShopResponse[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingShopId, setSavingShopId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const filteredShops = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return shops;

    return shops.filter((shop) =>
      [shop.shopId, shop.ownerId, shop.name, shop.location, shop.status]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalizedQuery)),
    );
  }, [query, shops]);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      setShops(await shopApi.getShops());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t("shops.loadError"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleStatusChange = async (shopId: string, status: ShopStatus) => {
    try {
      setSavingShopId(shopId);
      setError(null);
      setMessage(null);
      const updated = await shopApi.updateStatus(shopId, status);
      setShops((current) => current.map((shop) => (shop.shopId === shopId ? updated : shop)));
      setMessage(t("shops.updated"));
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : t("shops.updateError"));
    } finally {
      setSavingShopId(null);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">{t("shops.kicker")}</p>
          <h1>{t("shops.title")}</h1>
          <p>{t("shops.subtitle")}</p>
        </div>
      </div>

      <div className="admin-toolbar">
        <input
          className="admin-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("shops.searchPlaceholder")}
        />
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {message ? <div className="admin-notice success">{message}</div> : null}

      {loading ? (
        <div className="admin-empty">{t("shops.loading")}</div>
      ) : filteredShops.length === 0 ? (
        <div className="admin-empty">{t("shops.empty")}</div>
      ) : (
        <div className="admin-table-shell">
          <table className="admin-table">
            <thead>
              <tr>
                <th>{t("shops.shop")}</th>
                <th>{t("shops.owner")}</th>
                <th>{t("shops.location")}</th>
                <th>{t("shops.rating")}</th>
                <th>{t("common.status")}</th>
                <th className="admin-table-actions">{t("common.action")}</th>
              </tr>
            </thead>
            <tbody>
              {filteredShops.map((shop) => (
                <tr key={shop.shopId}>
                  <td>
                    <div className="admin-table-user">
                      <div className="admin-user-avatar">{shop.name?.slice(0, 1).toUpperCase() || "S"}</div>
                      <div>
                        <strong>{shop.name || t("shops.unnamed")}</strong>
                        <span>{shop.shopId}</span>
                      </div>
                    </div>
                  </td>
                  <td>{shop.ownerId}</td>
                  <td>{shop.location || "-"}</td>
                  <td>{shop.ratingAverage ?? 0} ({shop.ratingCount ?? 0})</td>
                  <td>
                    <span className={`admin-status ${shop.status === "ACTIVE" ? "resolved" : shop.status === "BLOCKED" ? "rejected" : "investigating"}`}>
                      {shop.status}
                    </span>
                  </td>
                  <td className="admin-table-actions">
                    <select
                      value={shop.status}
                      disabled={savingShopId === shop.shopId}
                      onChange={(event) => void handleStatusChange(shop.shopId, event.target.value as ShopStatus)}
                    >
                      {STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
