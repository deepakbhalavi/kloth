import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ProductGrid from '../components/product/ProductGrid';
import QuantitySelector from '../components/product/QuantitySelector';
import SizeGuideModal from '../components/product/SizeGuideModal';
import SizeSelector from '../components/product/SizeSelector';
import EmptyState from '../components/ui/EmptyState';
import { useAuth } from '../context/AuthContext';
import { MAX_QTY, useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { createShopifyCheckout, getProductById, getProducts, getWishlist, recordCheckoutOrder, toggleWishlistItem } from '../services/storeService';
import { formatPrice } from '../utils/formatPrice';
import { evaluateCoupon } from '../utils/pricing';

function getEstimatedDelivery() {
  const start = new Date();
  start.setDate(start.getDate() + 3);
  const end = new Date();
  end.setDate(end.getDate() + 5);
  const fmt = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return `${fmt(start)} – ${fmt(end)}`;
}

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addItem, couponCode } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState(undefined); // undefined = loading, null = not found
  const [allProducts, setAllProducts] = useState([]);
  const [related, setRelated] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [bestIndex, setBestIndex] = useState(0);

  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [activeImage, setActiveImage] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [sizeError, setSizeError] = useState('');
  const [buyingNow, setBuyingNow] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  // Wishlist state
  const [wishlisted, setWishlisted] = useState(false);

  // Right-panel accordion state
  const [openSection, setOpenSection] = useState('info');

  // PIN delivery check state
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [deliveryInfo, setDeliveryInfo] = useState(null);

  // Coupon code check state (placeholder only — codes announced via marquee on promo days)
  const [couponInput, setCouponInput] = useState('');
  const [checkedOffer, setCheckedOffer] = useState(null);

  useEffect(() => {
    setProduct(undefined);
    setSize('');
    setColor('');
    setActiveImage('');
    setQuantity(1);
    setSizeError('');
    setBuyingNow(false);
    setDeliveryInfo(null);
    setPinError('');
    setCouponInput('');
    setCheckedOffer(null);
    setOpenSection('info');

    Promise.all([getProductById(id), getProducts()]).then(([found, all]) => {
      setAllProducts(all);
      setProduct(found);
      if (found) {
        setColor(found.colors?.[0] || '');
        setActiveImage(found.image || '');
        setWishlisted(getWishlist().includes(found.id));
        const others = all.filter((p) => p.id !== found.id);
        const sameCat = others.filter((p) => p.category === found.category);
        const rest = others.filter((p) => p.category !== found.category);
        setRelated([...sameCat, ...rest].slice(0, 4));
        const featuredOthers = others.filter((p) => p.featured);
        setBestSellers((featuredOthers.length ? featuredOthers : others).slice(0, 3));
        setBestIndex(0);
      }
    });
  }, [id]);

  if (product === undefined) return <div className="container-k py-20 text-center text-muted">Loading…</div>;

  if (product === null) {
    return (
      <div className="container-k py-16">
        <EmptyState title="Product not found" message="This product may have been removed." actionLabel="Back to Shop" actionTo="/shop" />
      </div>
    );
  }

  const currentIdx = allProducts.findIndex((p) => p.id === product.id);
  const prevProduct = currentIdx >= 0 ? allProducts[(currentIdx - 1 + allProducts.length) % allProducts.length] : null;
  const nextProduct = currentIdx >= 0 ? allProducts[(currentIdx + 1) % allProducts.length] : null;
  const activeBest = bestSellers[bestIndex] || null;

  const matchedVariant =
    product.source === 'shopify'
      ? product.variants?.find(
          (v) =>
            (!color || v.color === color) &&
            (!size || v.size === size)
        ) || product.variants?.find((v) => !size || v.size === size) || product.variants?.[0]
      : null;

  const displayPrice = matchedVariant?.price || product.price;
  const galleryImages = product.images?.length ? product.images : [product.image];

  const handleSelectColor = (c) => {
    setColor(c);
    const v = product.variants?.find((x) => x.color === c && x.image);
    if (v?.image) setActiveImage(v.image);
  };

  const handleAdd = async (goToCheckout = false) => {
    if (!size) {
      setSizeError('Please select a size.');
      showToast('Please select a size first', 'error');
      return;
    }

    if (product.source === 'shopify' && matchedVariant && !matchedVariant.availableForSale) {
      showToast('This size & color is currently out of stock.', 'error');
      return;
    }

    if (goToCheckout && product.source === 'shopify' && matchedVariant?.id) {
      setBuyingNow(true);
      try {
        const checkoutUrl = await createShopifyCheckout(
          [{ variantId: matchedVariant.id, quantity }],
          couponCode,
          user?.email || ''
        );
        recordCheckoutOrder({
          items: [
            {
              productId: product.id,
              name: product.name,
              size,
              color,
              price: displayPrice,
              quantity,
              image: matchedVariant?.image || activeImage || product.image,
            },
          ],
          total: displayPrice * quantity,
          checkoutUrl,
          source: 'shopify',
        });
        window.location.href = checkoutUrl;
      } catch (err) {
        setBuyingNow(false);
        showToast(err.message || 'Could not open Shopify checkout.', 'error');
      }
      return;
    }

    addItem(product, size, quantity, {
      color,
      variantId: matchedVariant?.id || '',
      image: matchedVariant?.image || activeImage || product.image,
      price: displayPrice,
    });

    if (goToCheckout) {
      navigate('/checkout');
    } else {
      const label = color ? `${color} / ${size}` : size;
      showToast(`Added to cart: ${product.name} (${label}) × ${quantity}`);
    }
  };

  const handleWishlist = () => {
    const { saved } = toggleWishlistItem(product.id);
    setWishlisted(saved);
    showToast(saved ? `Saved "${product.name}" to wishlist` : 'Removed from wishlist');
  };

  const handleShare = async (channel) => {
    const url = window.location.href;
    if (channel === 'whatsapp') {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${product.name} — ${formatPrice(product.price)} ${url}`)}`, '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast('Product link copied');
    } catch {
      showToast('Link ready: ' + url);
    }
  };

  const handleCheckCoupon = (e) => {
    e.preventDefault();
    const itemSubtotal = product.price * quantity;
    const res = evaluateCoupon(couponInput, itemSubtotal);
    setCheckedOffer({
      valid: res.valid,
      message: res.valid
        ? `Valid! Saves ${formatPrice(res.discount)} on this item (apply in Cart or Checkout)`
        : res.error,
    });
  };

  const handlePinCheck = (e) => {
    e.preventDefault();
    const clean = pin.trim();
    if (!/^[1-9]\d{5}$/.test(clean)) {
      setPinError('Enter a valid 6-digit PIN code.');
      setDeliveryInfo(null);
      return;
    }
    setPinError('');
    setDeliveryInfo({
      pin: clean,
      eta: getEstimatedDelivery(),
    });
  };

  const toggleSection = (key) => setOpenSection((curr) => (curr === key ? '' : key));

  return (
    <div className="container-k py-6 sm:py-10">
      {/* Top Bar: Breadcrumb + Centered Prev/Next Product Arrows */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <nav className="text-xs font-medium text-muted sm:text-sm" aria-label="Breadcrumb">
          <Link to="/shop" className="hover:text-primary">Shop</Link>
          <span className="mx-2">/</span>
          <Link to={`/shop?category=${encodeURIComponent(product.category)}`} className="hover:text-primary">
            {product.category}
          </Link>
          <span className="mx-2">/</span>
          <span className="text-ink">{product.name}</span>
        </nav>

        {allProducts.length > 1 && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => prevProduct && navigate(`/product/${prevProduct.id}`)}
              aria-label="Previous product"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-line bg-white text-ink transition-all duration-200 hover:-translate-x-0.5 hover:border-ink"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => nextProduct && navigate(`/product/${nextProduct.id}`)}
              aria-label="Next product"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-ink text-white transition-all duration-200 hover:translate-x-0.5 hover:bg-primary"
            >
              →
            </button>
          </div>
        )}
      </div>

      {/* 3-Column Editorial Showcase */}
      <div key={product.id} className="auth-card-in grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
        {/* LEFT COLUMN: Bold Title, Size, Quantity, Pill CTAs & Share */}
        <div className="order-2 flex flex-col lg:order-1 lg:col-span-4 lg:pt-4">
          <p className="text-xs font-bold tracking-[0.2em] uppercase text-primary">{product.category}</p>
          <h1 className="mt-3 text-4xl leading-[1.05] font-extrabold tracking-tight text-ink sm:text-5xl">
            {product.name}
          </h1>
          <p className="mt-5 text-sm leading-relaxed text-muted sm:text-base">{product.description}</p>

          {/* Color, Size & Quantity */}
          <div className="mt-7 space-y-5">
            {product.colors?.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-medium">
                  Color {color && <span className="text-muted">: {color}</span>}
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((c) => {
                    const selected = c === color;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => handleSelectColor(c)}
                        className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          selected
                            ? 'border-ink bg-ink text-white'
                            : 'border-line bg-white text-ink hover:border-ink'
                        }`}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <div className="mb-1 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="cursor-pointer text-xs font-semibold text-primary underline-offset-4 hover:underline"
                >
                  Size Guide →
                </button>
              </div>
              <SizeSelector
                sizes={product.sizes}
                value={size}
                onChange={(s) => {
                  setSize(s);
                  setSizeError('');
                }}
                error={sizeError}
              />
            </div>

            <div className="flex items-center gap-4">
              <span className="text-xs font-bold tracking-[0.14em] uppercase text-muted">Qty</span>
              <QuantitySelector value={quantity} onChange={setQuantity} max={MAX_QTY} size="sm" />
            </div>
          </div>

          {/* Pill Action Buttons */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => handleAdd(false)}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-black hover:shadow-md active:scale-95"
            >
              <span>+</span>
              <span>Add to Cart</span>
            </button>
            <button
              type="button"
              disabled={buyingNow}
              onClick={() => handleAdd(true)}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-dark hover:shadow-md active:scale-95 disabled:opacity-60"
            >
              {buyingNow ? 'Opening Checkout…' : 'Buy Now'}
            </button>
          </div>

          {/* Minimal Share Bar */}
          <div className="mt-8 flex items-center gap-5 border-t border-line pt-6 text-xs font-medium text-muted">
            <button
              type="button"
              onClick={() => handleShare('copy')}
              className="group inline-flex cursor-pointer items-center gap-2 transition-colors hover:text-ink"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-white transition-colors group-hover:bg-primary">
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98" />
                </svg>
              </span>
              Copy Link
            </button>
            <button
              type="button"
              onClick={() => handleShare('whatsapp')}
              className="group inline-flex cursor-pointer items-center gap-2 transition-colors hover:text-ink"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-white transition-colors group-hover:bg-primary">
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                </svg>
              </span>
              Share
            </button>
          </div>
        </div>

        {/* CENTER COLUMN: Soft Tinted Editorial Image Stage with Floating Heart & Price */}
        <div className="order-1 lg:order-2 lg:col-span-5">
          <div className="relative overflow-hidden rounded-3xl bg-[#FDF2F0] p-4 sm:p-6">
            {/* Top floating bar: Heart (left) + Price (right) */}
            <div className="relative z-10 mb-3 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleWishlist}
                aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                aria-pressed={wishlisted}
                className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full shadow-sm transition-all duration-200 hover:scale-105 active:scale-95 ${
                  wishlisted ? 'bg-primary text-white' : 'bg-ink text-white hover:bg-primary'
                }`}
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill={wishlisted ? 'currentColor' : 'none'}
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                </svg>
              </button>

              <div className="flex items-baseline gap-2 rounded-full bg-white/90 px-4 py-2 shadow-xs backdrop-blur-xs">
                <span className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                  {formatPrice(displayPrice)}
                </span>
                <span className="text-xs font-semibold text-primary">Incl. taxes</span>
              </div>
            </div>

            {/* Product Image */}
            <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-white shadow-sm">
              <img
                src={activeImage || product.image}
                alt={product.name}
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
              />
            </div>

            {/* Gallery Thumbnails (for multi-image Shopify/Qikink products) */}
            {galleryImages.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {galleryImages.map((imgUrl, idx) => {
                  const isActive = (activeImage || product.image) === imgUrl;
                  return (
                    <button
                      key={imgUrl}
                      type="button"
                      onClick={() => setActiveImage(imgUrl)}
                      aria-label={`View photo ${idx + 1}`}
                      className={`h-16 w-14 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 bg-white transition-all ${
                        isActive ? 'border-primary shadow-xs' : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img src={imgUrl} alt="" className="h-full w-full object-cover" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Best Selling Mini-Card + Expandable Details / Delivery / Coupon */}
        <div className="order-3 space-y-6 lg:col-span-3">
          {/* Best Selling Mini Showcase */}
          {activeBest && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-bold text-ink">Best Selling</span>
                <Link
                  to="/shop"
                  className="text-sm font-semibold text-ink transition-transform duration-200 hover:translate-x-0.5 hover:-translate-y-0.5 hover:text-primary"
                  aria-label="View all best selling products"
                >
                  ↗
                </Link>
              </div>

              <Link
                to={`/product/${activeBest.id}`}
                className="group relative block overflow-hidden rounded-2xl bg-[#FDF2F0]"
              >
                <span className="absolute top-3 left-3 z-10 rounded-full bg-ink px-3 py-1 text-[11px] font-bold text-white">
                  {formatPrice(activeBest.price)}
                </span>
                <div className="aspect-[4/3] overflow-hidden">
                  <img
                    src={activeBest.image}
                    alt={activeBest.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
              </Link>

              <div className="mt-3 flex items-center justify-between gap-2">
                <Link
                  to={`/product/${activeBest.id}`}
                  className="truncate text-sm font-bold text-ink hover:text-primary"
                >
                  {activeBest.name}
                </Link>
                {bestSellers.length > 1 && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    {bestSellers.map((b, idx) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setBestIndex(idx)}
                        aria-label={`Show best seller ${idx + 1}: ${b.name}`}
                        className={`h-2 cursor-pointer rounded-full transition-all duration-200 ${
                          idx === bestIndex ? 'w-5 bg-ink' : 'w-2 bg-line hover:bg-muted'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Clean Bordered Info Stack (Product Info / Delivery / Coupon / Returns) */}
          <div className="divide-y divide-line rounded-2xl border border-line bg-white">
            {/* Product Info */}
            <div className="px-4 py-3.5">
              <button
                type="button"
                onClick={() => toggleSection('info')}
                className="flex w-full cursor-pointer items-center justify-between text-left text-sm font-bold text-ink"
              >
                <span>Product Info</span>
                <span className="text-base font-normal text-muted">{openSection === 'info' ? '−' : '+'}</span>
              </button>
              {openSection === 'info' && (
                <p className="auth-form-swap mt-2.5 text-xs leading-relaxed text-muted">
                  {product.description} Crafted for everyday comfort with clean stitching and a modern kloth fit.
                </p>
              )}
            </div>

            {/* Delivery Info + PIN Code Check */}
            <div className="px-4 py-3.5">
              <button
                type="button"
                onClick={() => toggleSection('delivery')}
                className="flex w-full cursor-pointer items-center justify-between text-left text-sm font-bold text-ink"
              >
                <span>Delivery Info</span>
                <span className="text-base font-normal text-muted">{openSection === 'delivery' ? '−' : '+'}</span>
              </button>
              {openSection === 'delivery' && (
                <div className="auth-form-swap mt-3 space-y-2.5">
                  <form onSubmit={handlePinCheck} className="flex gap-1.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={pin}
                      onChange={(e) => {
                        setPin(e.target.value.replace(/\D/g, ''));
                        if (pinError) setPinError('');
                      }}
                      placeholder="PIN code (e.g. 440001)"
                      aria-label="Delivery PIN code"
                      className={`input py-1.5 text-xs ${pinError ? 'input-error' : ''}`}
                    />
                    <button type="submit" className="btn-dark shrink-0 px-3 py-1.5 text-xs">
                      Check
                    </button>
                  </form>
                  {pinError && <p className="text-xs text-primary" role="alert">{pinError}</p>}
                  {deliveryInfo ? (
                    <p className="text-xs text-ink">
                      ✓ Est. delivery to {deliveryInfo.pin}:{' '}
                      <span className="font-semibold text-primary">{deliveryInfo.eta}</span>
                    </p>
                  ) : (
                    <p className="text-xs text-muted">Free delivery on orders over ₹1,999. Cash on Delivery available.</p>
                  )}
                </div>
              )}
            </div>

            {/* Coupon Code Check (Placeholder only) */}
            <div className="px-4 py-3.5">
              <button
                type="button"
                onClick={() => toggleSection('coupon')}
                className="flex w-full cursor-pointer items-center justify-between text-left text-sm font-bold text-ink"
              >
                <span>Coupon Check</span>
                <span className="text-base font-normal text-muted">{openSection === 'coupon' ? '−' : '+'}</span>
              </button>
              {openSection === 'coupon' && (
                <div className="auth-form-swap mt-3 space-y-2">
                  <form onSubmit={handleCheckCoupon} className="flex gap-1.5">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        if (checkedOffer) setCheckedOffer(null);
                      }}
                      placeholder="Enter coupon code"
                      aria-label="Check coupon code"
                      className="input py-1.5 text-xs uppercase"
                    />
                    <button type="submit" className="btn-outline shrink-0 px-3 py-1.5 text-xs">
                      Check
                    </button>
                  </form>
                  {checkedOffer && (
                    <p
                      role="status"
                      className={`text-xs font-medium ${checkedOffer.valid ? 'text-ink' : 'text-primary'}`}
                    >
                      {checkedOffer.valid ? '✓ ' : '• '}
                      {checkedOffer.message}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Returns Info */}
            <div className="px-4 py-3.5">
              <button
                type="button"
                onClick={() => toggleSection('returns')}
                className="flex w-full cursor-pointer items-center justify-between text-left text-sm font-bold text-ink"
              >
                <span>Returns Info</span>
                <span className="text-base font-normal text-muted">{openSection === 'returns' ? '−' : '+'}</span>
              </button>
              {openSection === 'returns' && (
                <p className="auth-form-swap mt-2.5 text-xs leading-relaxed text-muted">
                  Easy 15-day returns and exchanges on unworn items with original tags.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* You May Also Like */}
      {related.length > 0 && (
        <section className="mt-20 border-t border-line pt-12">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">You may also like</h2>
            <Link
              to={`/shop?category=${encodeURIComponent(product.category)}`}
              className="text-sm font-medium text-primary hover:underline"
            >
              More in {product.category} →
            </Link>
          </div>
          <ProductGrid products={related} />
        </section>
      )}

      <SizeGuideModal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} sizes={product.sizes} />
    </div>
  );
}
