import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { listProductVariantsByShop } from "../api/products";
import type { ProductVariantOption } from "../types/promotion";

type Props = {
  shopId: string;
  multiple?: boolean;
  value?: string[];
  onChange: (ids: string[]) => void;
  onItemsChange?: (items: ProductVariantOption[]) => void;
};

function formatCurrency(value?: number) {
  if (value == null) {
    return "--";
  }

  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);
}

export const ProductPicker = ({
  shopId,
  multiple = false,
  value = [],
  onChange,
  onItemsChange,
}: Props) => {
  const { t } = useTranslation();
  const [variants, setVariants] = useState<ProductVariantOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const fetchVariants = async (keyword = query) => {
    setLoading(true);
    setError(null);

    try {
      const result = await listProductVariantsByShop(shopId, { q: keyword, page: 1, size: 50 });
      setVariants(result);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t("marketing.productPicker.loadError") || "Could not load variants.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (shopId) {
      void fetchVariants("");
    }
  }, [shopId]);

  const selectedItems = useMemo(
    () => variants.filter((item) => value.includes(item.variantId)),
    [value, variants],
  );

  useEffect(() => {
    onItemsChange?.(selectedItems);
  }, [onItemsChange, selectedItems]);

  const toggle = (variantId: string) => {
    if (multiple) {
      onChange(value.includes(variantId) ? value.filter((item) => item !== variantId) : [...value, variantId]);
      return;
    }

    onChange(value.includes(variantId) ? [] : [variantId]);
  };

  return (
    <div className="picker-shell">
      <div className="picker-toolbar">
        <input
          className="picker-search"
          placeholder={t("marketing.productPicker.placeholder")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button className="btn-secondary" type="button" onClick={() => void fetchVariants()}>
          {t("marketing.productPicker.searchButton") || "Search"}
        </button>
      </div>

      {selectedItems.length > 0 ? (
        <div className="picker-selected">
          {selectedItems.map((item) => (
            <span className="picker-chip" key={item.variantId}>
              {item.productName} / {item.variantName}
            </span>
          ))}
        </div>
      ) : null}

      {loading ? <div className="picker-state">{t("marketing.productPicker.loading") || "Loading..."}</div> : null}
      {error ? <div className="picker-state picker-state-error">{error}</div> : null}

      {!loading && !error ? (
        <div className="picker-list">
          {variants.length > 0 ? (
            variants.map((item) => (
              <label className="picker-item" key={item.variantId}>
                <input
                  checked={value.includes(item.variantId)}
                  onChange={() => toggle(item.variantId)}
                  type={multiple ? "checkbox" : "radio"}
                />
                <div className="picker-thumb">
                  {item.imageUrl ? <img alt={item.productName} src={item.imageUrl} /> : <span>{t("products.imageFallback")}</span>}
                </div>
                <div className="picker-copy">
                  <strong>{item.productName}</strong>
                  <span>{item.variantName}</span>
                  <span>{formatCurrency(item.originalPrice)}</span>
                  <span>{t("marketing.productPicker.stock") || "Stock"}: {item.stockQuantity ?? "--"}</span>
                </div>
              </label>
            ))
          ) : (
            <div className="picker-state">{t("marketing.productPicker.empty") || "No matching variants."}</div>
          )}
        </div>
      ) : null}
    </div>
  );
};
