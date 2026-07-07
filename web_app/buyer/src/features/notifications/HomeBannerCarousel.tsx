import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getActiveBanners, type BannerResponse } from "./api";
import { CONFIG } from "../../configurations/configuration";

const fallbackBanners: BannerResponse[] = [
  {
    id: "fallback-seasonal-edit",
    imageUrl: "/lifestyle_banner.jpg",
    targetUrl: "/search?onPromotion=true",
    status: "ACTIVE",
    createdAt: "",
    updatedAt: "",
  },
  {
    id: "fallback-cozy-boutique",
    imageUrl: "/cozy_boutique_hero.jpg",
    targetUrl: "/search",
    status: "ACTIVE",
    createdAt: "",
    updatedAt: "",
  },
];

function resolveBannerImageUrl(imageUrl: string) {
  if (!imageUrl) return "";
  if (/^(https?:)?\/\//i.test(imageUrl) || imageUrl.startsWith("data:") || imageUrl.startsWith("/")) {
    return imageUrl;
  }

  return `${CONFIG.API_GATEWAY.replace(/\/api\/v1\/?$/, "")}/${imageUrl.replace(/^\/+/, "")}`;
}

export function HomeBannerCarousel() {
  const { t } = useTranslation();
  const [banners, setBanners] = useState<BannerResponse[]>(fallbackBanners);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getActiveBanners();
        const availableBanners = data.filter((item) => Boolean(item.imageUrl));
        setBanners(availableBanners.length > 0 ? availableBanners : fallbackBanners);
      } catch {
        setBanners(fallbackBanners);
      }
    };
    void load();
  }, []);

  const activeBanners = useMemo(() => banners.filter((item) => item.imageUrl), [banners]);
  const currentBanner = activeBanners[currentIndex] ?? activeBanners[0];

  useEffect(() => {
    if (currentIndex >= activeBanners.length) {
      setCurrentIndex(0);
    }
  }, [activeBanners.length, currentIndex]);

  useEffect(() => {
    if (activeBanners.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeBanners.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [activeBanners.length]);

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + activeBanners.length) % activeBanners.length);
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % activeBanners.length);
  };

  return (
    <section className="relative group w-full overflow-hidden rounded-[6px] bg-[var(--surface-2)] border border-[var(--border)] shadow-md" aria-label="Featured Banners">
      <div className="relative h-[170px] sm:h-[250px] lg:h-[330px]">
        {activeBanners.map((banner) => (
          <div
            key={banner.id}
            className={`absolute inset-0 bg-[var(--surface-2)] transition-all duration-700 ease-out ${
              activeBanners[currentIndex]?.id === banner.id
                ? "opacity-100 translate-x-0 scale-100"
                : "pointer-events-none opacity-0 translate-x-3 scale-[1.01]"
            }`}
          >
            <img 
              className="w-full h-full object-cover select-none" 
              src={resolveBannerImageUrl(banner.imageUrl)} 
              alt="Promotion" 
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[var(--primary)]/45 via-[var(--primary)]/10 to-transparent" />
            {banner.targetUrl && (
              <a 
                href={banner.targetUrl} 
                className="absolute inset-0 z-10 cursor-pointer"
                aria-label="View promotion"
              />
            )}
          </div>
        ))}
      </div>

      <div className="pointer-events-none absolute left-4 bottom-4 z-20 flex max-w-[70%] items-center gap-3 rounded-[4px] border border-white/20 bg-[var(--primary)]/70 px-3 py-2 text-white shadow-sm backdrop-blur-md sm:left-5 sm:bottom-5">
        <span className="hidden sm:block h-6 w-[1px] bg-white/25" />
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/75">{t("home.banner.eyebrow")}</p>
          <p className="truncate text-xs font-semibold text-white sm:text-sm">{t("home.banner.title")}</p>
        </div>
      </div>

      {activeBanners.length > 1 && (
        <>
          <button 
            type="button"
            onClick={goToPrevious}
            className="absolute left-3 top-1/2 z-30 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/90 text-[var(--text)] shadow-sm backdrop-blur-sm transition-all hover:bg-white active:scale-95 cursor-pointer sm:h-9 sm:w-9"
            aria-label="Previous banner"
          >
            <ChevronLeft size={16} />
          </button>
          <button 
            type="button"
            onClick={goToNext}
            className="absolute right-3 top-1/2 z-30 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/90 text-[var(--text)] shadow-sm backdrop-blur-sm transition-all hover:bg-white active:scale-95 cursor-pointer sm:h-9 sm:w-9"
            aria-label="Next banner"
          >
            <ChevronRight size={16} />
          </button>

          <div className="absolute bottom-4 right-4 z-30 flex gap-1.5 rounded-full bg-white/15 px-2 py-1.5 backdrop-blur-md sm:right-5 sm:bottom-5">
            {activeBanners.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${idx === currentIndex ? "w-6 bg-white" : "w-1.5 bg-white/55 hover:bg-white/80"}`}
                aria-label={`Go to banner ${idx + 1}`}
              />
            ))}
          </div>
        </>
      )}

      {currentBanner?.targetUrl && (
        <a
          href={currentBanner.targetUrl}
          className="absolute right-4 top-4 z-30 hidden rounded-[4px] bg-white px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[var(--primary)] shadow-sm transition-colors hover:bg-[var(--accent-soft)] sm:inline-flex"
        >
          {t("home.banner.cta")}
        </a>
      )}
    </section>
  );
}
