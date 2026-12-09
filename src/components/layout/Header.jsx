import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { CartIcon, CloseIcon, MenuIcon } from '../ui/Icons';
import Magnet from '../ui/Magnet';
import SearchBar from '../ui/SearchBar';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop' },
  { to: '/orders', label: 'Orders' },
];

const navClass = ({ isActive }) =>
  `nav-link text-sm font-medium hover:text-primary ${isActive ? 'nav-link-active text-primary' : 'text-ink'}`;

export default function Header() {
  const { user } = useAuth();
  const { count, cartPulse } = useCart();
  const [bagAnimTick, setBagAnimTick] = useState(0);

  useEffect(() => {
    if (cartPulse > 0) setBagAnimTick((t) => t + 1);
  }, [cartPulse]);
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [query, setQuery] = useState('');
  const [logoAnimKey, setLogoAnimKey] = useState(0);

  // Replay the logo top-left entrance whenever navigating to Home.
  useEffect(() => {
    if (location.pathname === '/') {
      setLogoAnimKey((k) => k + 1);
    }
  }, [location.pathname, location.key]);

  // Mirror the shop's ?q= in the header search box.
  useEffect(() => {
    setQuery(location.pathname === '/shop' ? params.get('q') || '' : '');
    setMenuOpen(false);
  }, [location.pathname, params]);

  // Subtle elevation transition when scrolling.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const submitSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <header
      className={`sticky top-0 z-40 overflow-x-clip border-b bg-white/95 backdrop-blur-md transition-all duration-300 ${
        scrolled ? 'border-line/80 shadow-sm' : 'border-line'
      }`}
    >
      <div className="container-k flex h-16 items-center gap-4 sm:h-20">
        <button
          className="-ml-2 cursor-pointer rounded-lg p-2 transition-transform duration-200 hover:bg-soft active:scale-95 md:hidden"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
        >
          <span className="block transition-transform duration-200">
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </span>
        </button>

        <Link
          key={logoAnimKey}
          to="/"
          className="logo-animate shrink-0"
          aria-label="kloth home"
        >
          <img src="/assets/kloth-link-dark.png" alt="kloth" className="h-7 w-auto sm:h-8" />
        </Link>

        <nav className="ml-6 hidden items-center gap-8 md:flex" aria-label="Main">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={navClass}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <form onSubmit={submitSearch} className="hidden sm:block" role="search">
            <SearchBar
              value={query}
              onChange={setQuery}
              className="w-48 transition-all duration-300 focus-within:w-60 lg:w-64 lg:focus-within:w-76"
            />
          </form>
          <Magnet
            padding={55}
            magnetStrength={2.2}
            maxOffset={14}
            scale={1.05}
            wrapperClassName="hidden md:inline-block"
          >
            <NavLink
              to="/auth"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-200 hover:bg-soft hover:text-primary ${
                  isActive ? 'text-primary' : 'text-ink'
                }`
              }
            >
              {user ? `Hi, ${user.fullName.split(' ')[0]}` : 'Join KLOTH'}
            </NavLink>
          </Magnet>
          <Magnet padding={55} magnetStrength={2} maxOffset={14} scale={1.08}>
            <Link
              to="/cart"
              onClick={() => setBagAnimTick((t) => t + 1)}
              className="group relative block rounded-lg p-2 text-ink transition-colors duration-200 hover:bg-soft hover:text-primary"
              aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}
            >
              {bagAnimTick > 0 && (
                <span
                  key={`drop-${bagAnimTick}`}
                  aria-hidden
                  className="cart-drop-dot pointer-events-none absolute top-1 left-1/2 h-2.5 w-2.5 rounded-full bg-primary"
                />
              )}
              <span
                key={`bag-${bagAnimTick}`}
                className={`block ${bagAnimTick > 0 ? 'cart-bag-catch' : ''}`}
              >
                <CartIcon className="h-6 w-6 transition-transform duration-200 group-hover:scale-105" />
              </span>
              {count > 0 && (
                <span
                  key={count}
                  data-testid="cart-count"
                  className="badge-pop absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-white shadow-xs"
                >
                  {count > 99 ? '99+' : count}
                </span>
              )}
            </Link>
          </Magnet>
        </div>
      </div>

      {menuOpen && (
        <div className="menu-slide-down border-t border-line bg-white md:hidden">
          <div className="container-k flex flex-col gap-1 py-4">
            <form onSubmit={submitSearch} className="mb-3 sm:hidden" role="search">
              <SearchBar value={query} onChange={setQuery} />
            </form>
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `rounded-lg px-2 py-2.5 text-base font-medium transition-all duration-200 hover:translate-x-1 hover:bg-soft hover:text-primary ${
                    isActive ? 'text-primary' : 'text-ink'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
            <NavLink
              to="/auth"
              className={({ isActive }) =>
                `rounded-lg px-2 py-2.5 text-base font-medium transition-all duration-200 hover:translate-x-1 hover:bg-soft hover:text-primary ${
                  isActive ? 'text-primary' : 'text-ink'
                }`
              }
            >
              {user ? `Account (${user.fullName.split(' ')[0]})` : 'Join KLOTH'}
            </NavLink>
          </div>
        </div>
      )}
    </header>
  );
}
