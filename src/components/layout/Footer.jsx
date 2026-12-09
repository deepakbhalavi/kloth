import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES } from '../../services/storeService';
import ScrollFloat from '../ui/ScrollFloat';
import ShinyText from '../ui/ShinyText';

function useNagpurTime() {
  const format = () =>
    new Date().toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  const [time, setTime] = useState(format);
  useEffect(() => {
    const id = setInterval(() => setTime(format()), 30000);
    return () => clearInterval(id);
  }, []);
  return time;
}

export default function Footer() {
  const time = useNagpurTime();
  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <footer className="mt-16 bg-white pt-2 pb-6">
      <div className="container-k">
        {/* Sleek Rounded Red Card (Faizur reference layout, compact height) */}
        <div className="relative overflow-hidden rounded-[2rem] bg-primary text-white sm:rounded-[2.5rem]">
          {/* Top 4-column content */}
          <div className="grid gap-8 px-6 pt-9 pb-6 sm:px-10 sm:pt-11 md:grid-cols-2 lg:grid-cols-12 lg:gap-8 lg:px-14 lg:pt-11 lg:pb-7">
            {/* Col 1: Brand Statement */}
            <div className="lg:col-span-3">
              <p className="max-w-[230px] text-base leading-snug font-semibold tracking-tight sm:text-lg">
                <ShinyText
                  text="kloth is minimal modern clothing built for every day."
                  color="rgba(255, 255, 255, 0.78)"
                  shineColor="#ffffff"
                  speed={2.6}
                  delay={0.8}
                  shineWidth={42}
                  softness={0.85}
                  glow={0.25}
                  trigger="loop"
                />
              </p>
            </div>

            {/* Col 2: Explore Links */}
            <div className="lg:col-span-2">
              <h3 className="text-xs font-semibold tracking-wide uppercase text-white/75">Explore</h3>
              <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm text-white/85 lg:grid-cols-1">
                <li>
                  <Link to="/" className="footer-link hover:text-white">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/shop" className="footer-link hover:text-white">
                    Shop All
                  </Link>
                </li>
                {CATEGORIES.map((c) => (
                  <li key={c}>
                    <Link
                      to={`/shop?category=${encodeURIComponent(c)}`}
                      className="footer-link hover:text-white"
                    >
                      {c}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/cart" className="footer-link hover:text-white">
                    Cart
                  </Link>
                </li>
                <li>
                  <Link to="/orders" className="footer-link hover:text-white">
                    My Orders
                  </Link>
                </li>
                <li>
                  <Link to="/support" className="footer-link hover:text-white">
                    Cancel / Help
                  </Link>
                </li>
              </ul>
            </div>

            {/* Col 3: Contact & Social Pill Chips */}
            <div className="lg:col-span-4">
              <h3 className="text-xs font-semibold tracking-wide uppercase text-white/75">Connect</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href="mailto:kloth@gmail.com"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-ink shadow-xs transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <span className="h-2 w-2 rounded-full bg-primary" aria-hidden />
                  kloth@gmail.com
                </a>
                <a
                  href="tel:7972341610"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-ink shadow-xs transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <span className="h-2 w-2 rounded-full bg-ink" aria-hidden />
                  7972341610
                </a>
                <a
                  href="https://www.kloth.com"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-ink shadow-xs transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <span className="h-2 w-2 rounded-full bg-primary" aria-hidden />
                  @kloth
                </a>
                <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-ink shadow-xs">
                  <span className="h-2 w-2 rounded-full bg-ink" aria-hidden />
                  Nagpur, IN
                </span>
              </div>
            </div>

            {/* Col 4: Stacked Action Links with Circular Arrows */}
            <div className="space-y-4 lg:col-span-3">
              <Link to="/shop" className="group block">
                <div className="flex items-center gap-2.5">
                  <span className="text-lg font-semibold tracking-tight text-white">Shop kloth</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-xs font-bold text-primary transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    ↗
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-white/75">Browse the latest essentials</p>
              </Link>

              <div className="border-t border-white/20 pt-4">
                <Link to="/auth" className="group block">
                  <div className="flex items-center gap-2.5">
                    <span className="text-lg font-semibold tracking-tight text-white">Join KLOTH</span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs font-bold text-white transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      ↗
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-white/75">Sign in or create account</p>
                </Link>
              </div>
            </div>
          </div>

          {/* Crisp, Compact White Brand Wordmark with ScrollFloat + Shine */}
          <div className="px-6 pt-2 pb-7 text-center sm:px-10 sm:pb-8 lg:px-14">
            <ScrollFloat
              effect="float"
              direction="up"
              animationDuration={1}
              ease="back.inOut(2)"
              scrollStart="top bottom+=10%"
              scrollEnd="bottom bottom"
              distance={110}
              stretch={1.7}
              smoothing={0.35}
              containerClassName="flex justify-center"
            >
              <Link to="/" aria-label="kloth home" className="logo-shine-loop select-none">
                <img
                  src="/assets/kloth-link-white.png"
                  alt="kloth"
                  className="mx-auto h-14 w-auto object-contain opacity-95 transition-transform duration-300 hover:scale-[1.02] sm:h-20 lg:h-24"
                />
              </Link>
            </ScrollFloat>
            <div className="mt-2">
              <ShinyText
                text="MINIMAL MODERN CLOTHING · WWW.KLOTH.COM"
                color="rgba(255, 255, 255, 0.65)"
                shineColor="#ffffff"
                speed={2.2}
                delay={0.5}
                shineWidth={38}
                softness={0.8}
                glow={0.3}
                trigger="loop"
                className="text-[11px] font-semibold tracking-[0.26em] uppercase"
              />
            </div>
          </div>
        </div>

        {/* Minimal Sub-Footer Bar on White Background */}
        <div className="mt-4 flex flex-col items-center justify-between gap-3 px-2 text-xs text-muted sm:flex-row">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>kloth ©{new Date().getFullYear()}</span>
            <span aria-hidden>·</span>
            <a href="https://www.kloth.com" target="_blank" rel="noreferrer" className="hover:text-ink">
              www.kloth.com
            </a>
            <span aria-hidden>·</span>
            <Link to="/orders" className="hover:text-primary">
              Track Order
            </Link>
            <span aria-hidden>·</span>
            <Link to="/support" className="hover:text-primary">
              Cancel / Support
            </Link>
            <span aria-hidden>·</span>
            <Link to="/admin" className="hover:text-primary">
              Admin
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <span>Nagpur</span>
            <span>{time}</span>
            <button
              type="button"
              onClick={scrollTop}
              className="cursor-pointer font-medium text-ink transition-colors hover:text-primary"
              aria-label="Back to top"
            >
              Top ↑
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
