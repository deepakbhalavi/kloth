import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatPrice } from '../../utils/formatPrice';
import CursorGrid from '../ui/CursorGrid';

const AUTO_MS = 6500;

export default function CampaignSlider({ campaigns = [], products = [] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);
  const total = campaigns.length;

  const prev = useCallback(() => {
    if (total < 2) return;
    setIndex((i) => (i - 1 + total) % total);
  }, [total]);

  const next = useCallback(() => {
    if (total < 2) return;
    setIndex((i) => (i + 1) % total);
  }, [total]);

  useEffect(() => {
    if (paused || total < 2) return;
    const id = setInterval(next, AUTO_MS);
    return () => clearInterval(id);
  }, [paused, total, next]);

  if (!total) return null;
  const slide = campaigns[index];

  const onTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 45) dx > 0 ? prev() : next();
  };

  return (
    <section
      className="container-k pt-6 sm:pt-8"
      aria-roledescription="carousel"
      aria-label="Campaigns and offers"
    >
      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className="group/slider relative overflow-hidden rounded-2xl bg-primary text-white"
      >
        {/* Subtle ambient lighting */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-black/15 blur-3xl"
        />

        {/* Interactive WebGL CursorGrid background + slide content */}
        <CursorGrid
          cellSize={52}
          color="#ffffff"
          gridColor="#ffffff"
          highlight="area"
          gridStyle="lines"
          radius={150}
          holdTime={350}
          fadeDuration={750}
          maxOpacity={0.55}
          fillOpacity={0.1}
          gridOpacity={0.12}
          spotlight={0.65}
          edgeFade={0.15}
          clickPulse
          intro
        >
        <div
          key={slide.id}
          className="relative flex flex-col gap-12 px-6 pt-12 pb-16 sm:px-14 sm:pt-16 sm:pb-20 lg:flex-row lg:items-center lg:justify-between lg:gap-10 lg:px-20 lg:py-20"
        >
          {/* Left column: campaign copy & CTAs */}
          <div className="max-w-xl lg:flex-1">
            <div className="hero-fade-1 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-[0.18em] uppercase backdrop-blur-xs">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" aria-hidden />
              {slide.badge}
            </div>

            <h1 className="hero-fade-2 mt-6 text-4xl leading-[1.06] font-bold tracking-tight sm:text-5xl lg:text-6xl">
              {slide.headlineLine1}
              <br />
              {slide.headlineLine2}
            </h1>

            <p className="hero-fade-3 mt-5 max-w-md text-base leading-relaxed text-white/85 sm:text-lg">
              {slide.subtitle}
            </p>

            <div className="hero-fade-4 mt-8 flex flex-wrap items-center gap-3">
              <Link to={slide.primaryCta.to} className="btn-white group px-7 py-3.5 shadow-sm">
                {slide.primaryCta.label}
                <span className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden>
                  →
                </span>
              </Link>
              {slide.secondaryCta && (
                <Link
                  to={slide.secondaryCta.to}
                  className="btn border border-white/35 bg-white/10 px-6 py-3.5 text-white backdrop-blur-xs hover:bg-white/20"
                >
                  {slide.secondaryCta.label}
                </Link>
              )}
            </div>

            {slide.highlights?.length > 0 && (
              <div className="hero-fade-4 mt-10 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/20 pt-6 text-xs font-medium text-white/80 sm:text-sm">
                {slide.highlights.map((h) => (
                  <span key={h}>{h}</span>
                ))}
              </div>
            )}
          </div>

          {/* Right column: animated live product showcase cards */}
          <div className="relative flex flex-1 items-center justify-center lg:justify-end">
            <div className="grid w-full max-w-md grid-cols-2 items-center gap-4 sm:gap-5 lg:max-w-lg">
              {(() => {
                // Prefer live Shopify products; if only 1 product exists, show its first 2 photos
                let cards = [];
                if (products.length >= 2) {
                  cards = products.slice(0, 2).map((p) => ({
                    key: p.id,
                    to: `/product/${p.id}`,
                    name: p.name,
                    price: p.price,
                    image: p.image,
                  }));
                } else if (products.length === 1) {
                  const p = products[0];
                  const imgs = p.images?.length >= 2 ? p.images.slice(0, 2) : [p.image, p.image];
                  cards = imgs.map((img, idx) => ({
                    key: `${p.id}-${idx}`,
                    to: `/product/${p.id}`,
                    name: idx === 0 ? p.name : `${p.category} Drop`,
                    price: p.price,
                    image: img,
                  }));
                } else {
                  cards = slide.featuredCards.map((c) => ({
                    key: c.id,
                    to: '/shop',
                    name: c.name,
                    price: c.price,
                    image: c.image,
                  }));
                }
                return cards.map((card, i) => (
                  <Link
                    key={card.key}
                    to={card.to}
                    className={`${
                      i === 0 ? 'hero-float' : 'hero-float-alt mt-8 sm:mt-10'
                    } hero-fade-3 group relative block overflow-hidden rounded-2xl bg-white p-2 shadow-xl transition-shadow duration-300 hover:shadow-2xl`}
                  >
                    <div className="aspect-[3/4] overflow-hidden rounded-xl bg-soft">
                      <img
                        src={card.image}
                        alt={card.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 px-1.5 pt-2.5 pb-1 text-ink">
                      <span className="truncate text-xs font-semibold sm:text-sm">{card.name}</span>
                      <span className="shrink-0 text-xs font-bold text-primary sm:text-sm">
                        {formatPrice(card.price)}
                      </span>
                    </div>
                  </Link>
                ));
              })()}
            </div>
          </div>
        </div>
        </CursorGrid>

        {/* Left / Right < > navigation buttons */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous campaign"
              className="absolute top-1/2 left-3 z-10 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-black/15 text-white backdrop-blur-sm transition-all duration-200 hover:scale-105 hover:bg-white hover:text-primary active:scale-95 sm:left-4 sm:h-11 sm:w-11"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>

            <button
              type="button"
              onClick={next}
              aria-label="Next campaign"
              className="absolute top-1/2 right-3 z-10 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-black/15 text-white backdrop-blur-sm transition-all duration-200 hover:scale-105 hover:bg-white hover:text-primary active:scale-95 sm:right-4 sm:h-11 sm:w-11"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>

            {/* Bottom slide dots & counter */}
            <div className="absolute inset-x-0 bottom-4 z-10 flex items-center justify-center gap-3">
              <div className="flex items-center gap-2 rounded-full bg-black/15 px-3 py-1.5 backdrop-blur-xs">
                {campaigns.map((c, i) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Go to slide ${i + 1}: ${c.badge}`}
                    aria-current={i === index ? 'true' : undefined}
                    className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                      i === index ? 'w-7 bg-white' : 'w-2 bg-white/45 hover:bg-white/75'
                    }`}
                  />
                ))}
                <span className="ml-1.5 text-[11px] font-semibold tracking-wider text-white/85">
                  0{index + 1} / 0{total}
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
