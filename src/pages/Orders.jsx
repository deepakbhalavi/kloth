import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/ui/EmptyState';
import { CloseIcon } from '../components/ui/Icons';
import PageHeader from '../components/ui/PageHeader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SHOPIFY_CONFIG } from '../services/storeService';
import { formatPrice } from '../utils/formatPrice';

function statusBadge(order) {
  if (order.cancelledAt) {
    return { label: 'Cancelled', cls: 'bg-primary/10 text-primary' };
  }
  if (order.fulfillmentStatus === 'FULFILLED') {
    return { label: 'Shipped', cls: 'bg-ink text-white' };
  }
  if (order.fulfillmentStatus === 'IN_PROGRESS' || order.fulfillmentStatus === 'PARTIALLY_FULFILLED') {
    return { label: 'Printing / Packing', cls: 'bg-soft text-ink' };
  }
  return { label: 'Confirmed', cls: 'bg-soft text-ink' };
}

export default function Orders() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasLoaded, setHasLoaded] = useState(false);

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

  // Only load orders when the user is logged in; clear immediately on sign-out
  useEffect(() => {
    if (user?.email) {
      loadOrders(user.email);
    } else {
      setOrders([]);
      setError('');
      setHasLoaded(false);
    }
  }, [user?.email, loadOrders]);

  // Close modal on Escape
  useEffect(() => {
    if (!confirmOrder) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !cancelling) setConfirmOrder(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmOrder, cancelling]);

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
    <div className="container-k">
      <div className="mx-auto max-w-3xl">
        <PageHeader
          title="My Orders"
          subtitle="Track your shipments or cancel eligible orders with one click."
        />

        {/* Signed-in account bar (locked to logged-in user's email only) */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-soft/50 px-4 py-3 text-xs">
          <span className="text-muted">
            Signed in as <span className="font-semibold text-ink">{user.email}</span>
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={() => loadOrders(user.email)}
            className="cursor-pointer font-semibold text-ink hover:text-primary"
          >
            {loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 text-sm text-primary"
          >
            {error}
          </div>
        )}

        {/* Single-Column Vertical Order List */}
        {loading || !hasLoaded ? (
          <div className="py-16 text-center text-sm text-muted">Loading your orders…</div>
        ) : orders.length === 0 ? (
          <EmptyState
            title="No orders yet"
            message={`You haven't placed any orders with ${user.email} yet. Explore the collection to get started.`}
            actionLabel="Start Shopping"
            actionTo="/shop"
          />
        ) : (
          <ul className="space-y-4">
            {orders.map((order) => {
              const badge = statusBadge(order);
              return (
                <li
                  key={order.id}
                  className="rounded-2xl border border-line bg-white p-5 transition-shadow hover:shadow-xs sm:p-6"
                >
                  {/* Order Top Row */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-base font-bold text-ink">{order.name}</span>
                      <span className={`rounded-full px-3 py-0.5 text-xs font-semibold ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <span className="text-xs text-muted">
                        {new Date(order.createdAt).toLocaleString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <span className="text-base font-bold text-ink">{formatPrice(order.total)}</span>
                  </div>

                  {/* Line Items */}
                  <ul className="mt-4 divide-y divide-line">
                    {order.items.map((item, idx) => (
                      <li key={`${order.id}-${idx}`} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.title}
                            className="h-16 w-14 shrink-0 rounded-lg bg-soft object-cover"
                          />
                        ) : (
                          <div className="h-16 w-14 shrink-0 rounded-lg bg-soft" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">{item.title}</p>
                          <p className="mt-0.5 text-xs text-muted">
                            {item.variantTitle ? `${item.variantTitle} · ` : ''}Qty {item.quantity}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-semibold text-ink">
                          {formatPrice(item.price * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {/* Order Actions Row */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      {order.tracking?.url ? (
                        <a
                          href={order.tracking.url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-primary hover:underline"
                        >
                          Track Shipment ({order.tracking.company || order.tracking.number}) ↗
                        </a>
                      ) : (
                        <a
                          href={SHOPIFY_CONFIG.accountUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-muted hover:text-ink hover:underline"
                        >
                          View Shipment Status ↗
                        </a>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      {order.canCancel ? (
                        <button
                          type="button"
                          onClick={() => setConfirmOrder(order)}
                          className="cursor-pointer rounded-full border border-primary px-4 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
                        >
                          Cancel Order
                        </button>
                      ) : !order.cancelledAt ? (
                        <Link
                          to="/support"
                          className="text-xs font-medium text-muted hover:text-primary hover:underline"
                        >
                          {order.cancelBlockedReason ? `${order.cancelBlockedReason} · Help` : 'Need help?'}
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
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
