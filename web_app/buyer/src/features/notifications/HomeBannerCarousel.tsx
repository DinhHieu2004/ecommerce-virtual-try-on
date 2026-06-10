import { useEffect, useMemo, useState } from "react";
import { getActiveBanners, type BannerResponse } from "./api";
import "./HomeBannerCarousel.css";

export function HomeBannerCarousel() {
  const [banners, setBanners] = useState<BannerResponse[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(1);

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

  const goNext = () => {
    if (activeBanners.length <= 1) return;

    setDirection(1);
    setCurrentIndex((current) => {
      if (current >= activeBanners.length - 1) {
        return Math.max(0, activeBanners.length - 2);
      }
      return current + 1;
    });
  };

  const goPrev = () => {
    if (activeBanners.length <= 1) return;

    setDirection(-1);
    setCurrentIndex((current) => {
      if (current <= 0) {
        return Math.min(activeBanners.length - 1, 1);
      }
      return current - 1;
    });
  };

  useEffect(() => {
    if (activeBanners.length <= 1) {
      setCurrentIndex(0);
      setDirection(1);
      return;
    }

    const timer = window.setInterval(() => {
      setCurrentIndex((current) => {
        if (current === 0) {
          setDirection(1);
          return 1;
        }

        if (current === activeBanners.length - 1) {
          setDirection(-1);
          return Math.max(0, current - 1);
        }

        return current + direction;
      });
    }, 2000);

    return () => window.clearInterval(timer);
  }, [activeBanners.length, direction]);

  if (activeBanners.length === 0) {
    return null;
  }

  return (
    <section className="home-banner-section" aria-label="Banner">
      <div className="home-banner-viewport">
        {activeBanners.length > 1 ? (
          <>
            <button type="button" className="home-banner-control prev" onClick={goPrev} aria-label="Banner trước">
              ‹
            </button>
            <button type="button" className="home-banner-control next" onClick={goNext} aria-label="Banner tiếp">
              ›
            </button>
          </>
        ) : null}

        <div
          className="home-banner-track"
          style={{
            transform: `translateX(-${currentIndex * 100}%)`,
          }}
        >
          {activeBanners.map((banner) => (
            banner.targetUrl ? (
              <a key={banner.id} className="home-banner-slide" href={banner.targetUrl} aria-label="Banner">
                <img className="home-banner-image" src={banner.imageUrl || ""} alt="Banner" />
              </a>
            ) : (
              <div key={banner.id} className="home-banner-slide" aria-label="Banner">
                <img className="home-banner-image" src={banner.imageUrl || ""} alt="Banner" />
              </div>
            )
          ))}
        </div>
      </div>

      {activeBanners.length > 1 ? (
        <div className="home-banner-dots" aria-hidden="true">
          {activeBanners.map((banner, index) => (
            <button
              key={banner.id}
              type="button"
              className={`home-banner-dot ${index === currentIndex ? "active" : ""}`}
              onClick={() => setCurrentIndex(index)}
              aria-label={`Banner ${index + 1}`}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
