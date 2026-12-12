import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/ui/EmptyState';
import { CloseIcon } from '../components/ui/Icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SHOPIFY_CONFIG } from '../services/storeService';
import { formatPrice } from '../utils/formatPrice';

const TABS = [
  { id: 'all', label: 'Orders' },
  { id: 'unshipped', label: 'Not Yet Shipped' },
  { id: 'cancelled', label: 'Cancelled Orders' },
];

const RANGES = [
  { id: '30d', label: 'Past 30 Days', days: 30 },
  { id: '6m', label: 'Past 6 Months', days: 180 },
  { id: '1y', label: 'Past 1 Year', days: 365 },
  { id: 'all', label: 'All Time', days: null },
];

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatReturnDate(iso) {
  const d = new Date(iso);
  d.setDate(d.getDate() + 20);
  return formatDate(d.toISOString());
}

function getStatusHeadline(order) {
  if (order.cancelledAt) {
    return { text: `Cancelled ${formatDate(order.cancelledAt)}`, tone: 'text-primary' };
  }
  if (order.fulfillmentStatus === 'FULFILLED') {
    return { text: 'Shipped · On the way', tone: 'text-ink' };
  }
  if (order.fulfillmentStatus === 'IN_PROGRESS' || order.fulfillmentStatus === 'PARTIALLY_FULFILLED') {
    return { text: 'Printing & Packing', tone: 'text-ink' };
  }
  return { text: `Order Placed · ${formatDate(order.createdAt)}`, tone: 'text-ink' };
}

export default function Orders() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasLoaded, setHasLoaded] = useState(false);

  const [tab, setTab] = useState('all');
  const [range, setRange] = useState('1y');
  const [dismissedBanners, setDismissedBanners] = useState({});

  // Confirmation modal state
  const [confirmOrder, setConfirmOrder] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadOrders = useCallback(async (targetEmail) => {
    const clean = (targetEmail || '').trim().toLowerCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: clean }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not load your orders right now.');
        setOrders([]);
      } else {
        setOrders(data.orders || []);
      }
      setHasLoaded(true);
    } catch {
      setError('Could not connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.email) {
      loadOrders(user.email);
    } else {
      setOrders([]);
      setError('');
      setHasLoaded(false);
    }
  }, [user?.email, loadOrders]);

  useEffect(() => {
    if (!confirmOrder) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !cancelling) setConfirmOrder(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmOrder, cancelling]);

  const filteredOrders = useMemo(() => {
    const selectedRange = RANGES.find((r) => r.id === range);
    const cutoff = selectedRange?.days ? Date.now() - selectedRange.days * 24 * 60 * 60 * 1000 : null;

    return orders.filter((o) => {
      if (cutoff && new Date(o.createdAt).getTime() < cutoff) return false;
      if (tab === 'cancelled') return Boolean(o.cancelledAt);
      if (tab === 'unshipped') return !o.cancelledAt && o.fulfillmentStatus !== 'FULFILLED';
      return true;
    });
  }, [orders, tab, range]);

  const handleConfirmCancel = async () => {
    if (!confirmOrder || !user?.email || cancelling) return;
    setCancelling(true);
    try {
      const res = await fetch('/api/cancel-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: confirmOrder.name,
          email: user.email,
          reason: 'Cancelled by customer from Orders list',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || 'Could not cancel this order.', 'error');
        setConfirmOrder(null);
        return;
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.id === confirmOrder.id
            ? { ...o, cancelledAt: new Date().toISOString(), canCancel: false, cancelBlockedReason: 'Cancelled' }
            : o
        )
      );
      showToast(`Order ${confirmOrder.name} cancelled`);
      setConfirmOrder(null);
    } catch {
      showToast('Network error while cancelling order.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  // Strict Login Gate: visitors MUST sign in before viewing any orders
  if (!user) {
    return (
      <div className="container-k py-14 sm:py-20">
        <div className="auth-card-in mx-auto max-w-md rounded-2xl border border-line bg-white p-8 text-center shadow-xs">
          <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold tracking-wide text-primary uppercase">
            Account Required
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-ink">Sign in to view your orders</h1>
          <p className="mt-2.5 text-sm leading-relaxed text-muted">
            Log in to your kloth account to see your orders, track live shipments, and cancel eligible orders directly.
          </p>
          <div className="mt-7 flex flex-col gap-3">
            <Link to="/signin" state={{ from: '/orders' }} className="btn-primary w-full py-3">
              Sign In
            </Link>
            <Link to="/signup" state={{ from: '/orders' }} className="btn-outline w-full py-3">
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-k py-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        {/* Title Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Your Orders</h1>
          <button
            type="button"
            disabled={loading}
            onClick={() => loadOrders(user.email)}
            className="cursor-pointer text-xs font-semibold text-muted transition-colors hover:text-primary"
          >
            {loading ? 'Refreshing…' : `↻ Refresh (${user.email})`}
          </button>
        </div>

        {/* Filter Tabs + Time Range Select (Exact Reference Layout) */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Order filter">
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                    active ? 'bg-primary/10 font-semibold text-primary' : 'text-ink hover:bg-soft'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="order-range" className="sr-only">
              Time period
            </label>
            <select
              id="order-range"
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="cursor-pointer rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-medium text-ink outline-none transition focus:border-ink sm:text-sm"
            >
              {RANGES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 text-sm text-primary"
          >
            {error}
          </div>
        )}

        {/* Single-Column Order History Cards */}
        <div className="mt-6">
          {loading || !hasLoaded ? (
            <div className="py-16 text-center text-sm text-muted">Loading your orders…</div>
          ) : filteredOrders.length === 0 ? (
            <EmptyState
              title={tab === 'cancelled' ? 'No cancelled orders' : tab === 'unshipped' ? 'No pending shipments' : 'No orders found'}
              message={
                orders.length === 0
                  ? `You haven't placed any orders with ${user.email} yet.`
                  : 'Try switching tabs or selecting a wider time range.'
              }
              actionLabel={orders.length === 0 ? 'Start Shopping' : 'Show All Orders'}
              actionTo={orders.length === 0 ? '/shop' : undefined}
              onAction={
                orders.length > 0
                  ? () => {
                      setTab('all');
                      setRange('all');
                    }
                  : undefined
              }
            />
          ) : (
            <ul className="space-y-5">
              {filteredOrders.map((order) => {
                const headline = getStatusHeadline(order);
                const showRateBanner = order.fulfillmentStatus === 'FULFILLED' && !dismissedBanners[order.id];
                const trackHref = order.tracking?.url || SHOPIFY_CONFIG.accountUrl;

                return (
                  <li
                    key={order.id}
                    className="overflow-hidden rounded-2xl border border-line bg-white transition-shadow hover:shadow-xs"
                  >
                    {/* Card Metadata Header */}
                    <div className="flex flex-col justify-between gap-5 border-b border-line px-5 py-5 sm:px-6 lg:flex-row lg:items-center">
                      <div className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-3 lg:flex lg:items-center lg:gap-12">
                        <div>
                          <p className="text-xs text-muted">Order Date :</p>
                          <p className="mt-1 text-sm font-semibold text-ink">{formatDate(order.createdAt)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted">Total Amount :</p>
                          <p className="mt-1 text-sm font-semibold text-ink">{formatPrice(order.total)}</p>
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <p className="text-xs text-muted">Ship To :</p>
                          <p className="mt-1 text-sm font-semibold text-ink">{order.shipTo || 'India'}</p>
                        </div>
                      </div>

                      <div className="flex flex-col items-start gap-2.5 lg:items-end">
                        <p className="text-xs text-muted">
                          Order : <span className="font-bold text-ink">{order.name}</span>
                        </p>
                        <div className="flex flex-wrap items-center gap-2.5">
                          {order.canCancel ? (
                            <button
                              type="button"
                              onClick={() => setConfirmOrder(order)}
                              className="cursor-pointer rounded-lg border border-line bg-white px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-primary hover:text-primary"
                            >
                              Cancel Order
                            </button>
                          ) : (
                            <Link
                              to="/support"
                              className="rounded-lg border border-line bg-white px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-ink"
                            >
                              Need Help
                            </Link>
                          )}

                          <a
                            href={trackHref}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-dark"
                          >
                            {order.tracking?.url ? 'Track Shipment' : 'View Order'}
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="px-5 py-5 sm:px-6">
                      {/* Optional Dismissible Feedback Strip */}
                      {showRateBanner && (
                        <div className="mb-5 flex items-center justify-between gap-3 rounded-lg bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                          <span>★ Enjoying your kloth order? Share your feedback with us anytime.</span>
                          <button
                            type="button"
                            onClick={() => setDismissedBanners((b) => ({ ...b, [order.id]: true }))}
                            aria-label="Dismiss"
                            className="cursor-pointer font-bold hover:text-ink"
                          >
                            ×
                          </button>
                        </div>
                      )}

                      <p className={`text-sm font-bold sm:text-base ${headline.tone}`}>{headline.text}</p>

                      <ul className="mt-4 divide-y divide-line">
                        {order.items.map((item, idx) => {
                          const productLink = item.productId ? `/product/${item.productId}` : '/shop';
                          return (
                            <li
                              key={`${order.id}-${idx}`}
                              className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                            >
                              <Link
                                to={productLink}
                                className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-line bg-soft"
                              >
                                {item.image ? (
                                  <img
                                    src={item.image}
                                    alt={item.title}
                                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                                  />
                                ) : null}
                              </Link>

                              <div className="min-w-0 flex-1">
                                <Link
                                  to={productLink}
                                  className="block text-base font-semibold text-ink hover:text-primary"
                                >
                                  {item.title}
                                  {item.variantTitle ? ` (${item.variantTitle})` : ''}
                                </Link>
                                <p className="mt-1 text-xs text-muted">
                                  Qty: {item.quantity} · {formatPrice(item.price)} each
                                  {!order.cancelledAt && ` · Return or Replace eligible through ${formatReturnDate(order.createdAt)}`}
                                </p>

                                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-semibold text-primary">
                                  <Link
                                    to={productLink}
                                    className="inline-flex items-center gap-1.5 hover:underline"
                                  >
                                    <span aria-hidden>↻</span> Buy it again
                                  </Link>
                                  <span className="text-line" aria-hidden>|</span>
                                  <Link
                                    to={productLink}
                                    className="inline-flex items-center gap-1.5 hover:underline"
                                  >
                                    <span aria-hidden>◎</span> View Product
                                  </Link>
                                </div>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Cancel Order Confirmation Pop-up Modal */}
      {confirmOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-modal-title"
          onClick={() => !cancelling && setConfirmOrder(null)}
        >
          <div
            className="auth-card-in w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold uppercase text-primary">
                  Confirm Cancellation
                </span>
                <h2 id="cancel-modal-title" className="mt-2.5 text-xl font-bold tracking-tight text-ink">
                  Cancel order {confirmOrder.name}?
                </h2>
              </div>
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setConfirmOrder(null)}
                aria-label="Close"
                className="cursor-pointer rounded-lg p-1.5 text-muted hover:bg-soft hover:text-ink"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-muted">
              Are you sure you want to cancel order <span className="font-semibold text-ink">{confirmOrder.name}</span>{' '}
              ({formatPrice(confirmOrder.total)})? This action cannot be undone. Prepaid orders are refunded
              automatically.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setConfirmOrder(null)}
                className="btn-outline px-5 py-2.5 text-sm"
              >
                Keep Order
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleConfirmCancel}
                className="btn-primary px-5 py-2.5 text-sm"
              >
                {cancelling ? 'Cancelling…' : 'Yes, Cancel Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
