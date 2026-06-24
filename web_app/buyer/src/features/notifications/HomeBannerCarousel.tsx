import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getActiveBanners, type BannerResponse } from "./api";

export function HomeBannerCarousel() {
  const [banners, setBanners] = useState<BannerResponse[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getActiveBanners();
        setBanners(data.filter((item) => Boolean(item.imageUrl)));
      } catch {
        setBanners([]);
      }
    };
    void load();
  }, []);

  const activeBanners = useMemo(() => banners.filter((item) => item.imageUrl), [banners]);

  useEffect(() => {
    if (activeBanners.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeBanners.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [activeBanners.length]);

  if (activeBanners.length === 0) return null;

  return (
    <section className="relative group w-full overflow-hidden rounded-lg bg-[var(--surface-2)] border border-[var(--border)] shadow-sm" aria-label="Featured Banners">
      {/* Track */}
      <div 
        className="flex transition-transform duration-500 ease-out h-[220px] sm:h-[320px] lg:h-[380px]"
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {activeBanners.map((banner) => (
          <div key={banner.id} className="min-w-full h-full relative bg-[var(--surface-2)]">
            <img 
              className="w-full h-full object-cover select-none" 
              src={banner.imageUrl || ""} 
              alt="Promotion" 
            />
            {banner.targetUrl && (
              <a 
                href={banner.targetUrl} 
                className="absolute inset-0 cursor-pointer"
                aria-label="View promotion"
              />
            )}
          </div>
        ))}
      </div>

      {/* Controls */}
      {activeBanners.length > 1 && (
        <>
          <button 
            onClick={() => setCurrentIndex((prev) => (prev - 1 + activeBanners.length) % activeBanners.length)}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 backdrop-blur-sm text-[var(--text)] rounded-full border border-[var(--border)] shadow-sm opacity-0 group-hover:opacity-100 transition-all hover:bg-white active:scale-95"
            aria-label="Previous banner"
          >
            <ChevronLeft size={16} />
          </button>
          <button 
            onClick={() => setCurrentIndex((prev) => (prev + 1) % activeBanners.length)}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 backdrop-blur-sm text-[var(--text)] rounded-full border border-[var(--border)] shadow-sm opacity-0 group-hover:opacity-100 transition-all hover:bg-white active:scale-95"
            aria-label="Next banner"
          >
            <ChevronRight size={16} />
          </button>

          {/* Indicators */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 bg-black/10 backdrop-blur-xs py-1 px-2 rounded-full">
            {activeBanners.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={`h-1.5 rounded-full transition-all ${idx === currentIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/55'}`}
                aria-label={`Go to banner ${idx + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
