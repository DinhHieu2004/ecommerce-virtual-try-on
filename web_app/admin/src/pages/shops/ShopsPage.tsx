import { useEffect, useMemo, useState } from "react";
import { shopApi, type ShopResponse, type ShopStatus } from "../../features/shops/api";

const STATUS_OPTIONS: ShopStatus[] = ["PENDING", "ACTIVE", "BLOCKED"];

export function ShopsPage() {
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
      setError(loadError instanceof Error ? loadError.message : "Unable to load shops.");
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
      setMessage("Shop status updated.");
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Unable to update shop status.");
    } finally {
      setSavingShopId(null);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-kicker">Shop management</p>
          <h1>Shops</h1>
          <p>Review sellers and control shop availability.</p>
        </div>
      </div>

      <div className="admin-toolbar">
        <input
          className="admin-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by shop, owner, location, status or ID"
        />
      </div>

      {error ? <div className="admin-notice error">{error}</div> : null}
      {message ? <div className="admin-notice success">{message}</div> : null}

      {loading ? (
        <div className="admin-empty">Loading shops...</div>
      ) : filteredShops.length === 0 ? (
        <div className="admin-empty">No shops found.</div>
      ) : (
        <div className="admin-table-shell">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Shop</th>
                <th>Owner</th>
                <th>Location</th>
                <th>Rating</th>
                <th>Status</th>
                <th className="admin-table-actions">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredShops.map((shop) => (
                <tr key={shop.shopId}>
                  <td>
                    <div className="admin-table-user">
                      <div className="admin-user-avatar">{shop.name?.slice(0, 1).toUpperCase() || "S"}</div>
                      <div>
                        <strong>{shop.name || "Unnamed shop"}</strong>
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
