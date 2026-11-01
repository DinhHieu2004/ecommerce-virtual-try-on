import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";

export interface SiteWideDiscount {
  discountId: string;
  code: string;
  name: string;
  description?: string | null;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  stackableWithShopPromotions: boolean;
  startTime: string;
  endTime: string;
}

type SiteWideDiscountContextValue = {
  discount: SiteWideDiscount | null;
  loading: boolean;
};

const SiteWideDiscountContext = createContext<SiteWideDiscountContextValue>({
  discount: null,
  loading: true,
});

export function SiteWideDiscountProvider({ children }: { children: ReactNode }) {
  const [discount, setDiscount] = useState<SiteWideDiscount | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const response = await httpClient.get<{ code: number; result?: SiteWideDiscount | null }>(
          API.MARKETING.ACTIVE_SITE_WIDE_DISCOUNT,
        );
        if (!cancelled) {
          setDiscount(response.data.code === 1000 ? response.data.result ?? null : null);
        }
      } catch {
        if (!cancelled) setDiscount(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(() => ({ discount, loading }), [discount, loading]);
  return <SiteWideDiscountContext.Provider value={value}>{children}</SiteWideDiscountContext.Provider>;
}

export const useSiteWideDiscount = () => useContext(SiteWideDiscountContext);

export const canApplySiteWideDiscount = (
  discount: SiteWideDiscount | null,
  hasShopPromotion: boolean,
) => Boolean(discount && (discount.stackableWithShopPromotions || !hasShopPromotion));

export const formatSiteWideDiscountValue = (discount: SiteWideDiscount, locale: string) =>
  discount.discountType === "PERCENTAGE"
    ? `${discount.discountValue}%`
    : new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
      }).format(discount.discountValue);

export const calculateSiteWideDisplayPrice = (
  discount: SiteWideDiscount | null,
  hasShopPromotion: boolean,
  currentPrice?: number | null,
) => {
  if (
    !discount ||
    discount.discountType !== "PERCENTAGE" ||
    !canApplySiteWideDiscount(discount, hasShopPromotion) ||
    currentPrice == null ||
    currentPrice <= 0
  ) {
    return null;
  }

  const percentage = Math.min(Math.max(discount.discountValue, 0), 100);
  return Math.max(0, currentPrice * (1 - percentage / 100));
};
