import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/ui/EmptyState';
import { CloseIcon } from '../components/ui/Icons';
import PageHeader from '../components/ui/PageHeader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SHOPIFY_CONFIG } from '../services/storeService';
import { formatPrice } from '../utils/formatPrice';

const EMAIL_STORAGE_KEY = 'kloth_orders_email';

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

  const [email, setEmail] = useState(() => user?.email || localStorage.getItem(EMAIL_STORAGE_KEY) || '');
  const [activeEmail, setActiveEmail] = useState(() => user?.email || localStorage.getItem(EMAIL_STORAGE_KEY) || '');
  const [showEmailForm, setShowEmailForm] = useState(
    () => !(user?.email || localStorage.getItem(EMAIL_STORAGE_KEY))
  );
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasLoaded, setHasLoaded] = useState(false);

  // Confirmation modal state
  const [confirmOrder, setConfirmOrder] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadOrders = useCallback(async (targetEmail) => {
    const clean = (targetEmail || '').trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError('Please enter a valid email address.');
      return;
    }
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
        setError(data.error || 'Could not load orders right now.');
        setOrders([]);
      } else {
        setOrders(data.orders || []);
        setActiveEmail(clean);
        setShowEmailForm(false);
        try {
          localStorage.setItem(EMAIL_STORAGE_KEY, clean);
        } catch {}
      }
      setHasLoaded(true);
    } catch {
      setError('Could not connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Keep orders email strictly synced with the currently signed-in account
  useEffect(() => {
    if (user?.email) {
      const nextEmail = user.email.trim().toLowerCase();
      setEmail(nextEmail);
      setActiveEmail(nextEmail);
      setShowEmailForm(false);
    } else {
      const saved = localStorage.getItem(EMAIL_STORAGE_KEY) || '';
      if (!saved) {
        setEmail('');
        setActiveEmail('');
        setOrders([]);
        setHasLoaded(false);
        setShowEmailForm(true);
      }
    }
  }, [user?.email]);

  // Auto-load orders whenever activeEmail is set
  useEffect(() => {
    if (activeEmail) {
      loadOrders(activeEmail);
    }
  }, [activeEmail, loadOrders]);

  // Close modal on Escape
  useEffect(() => {
    if (!confirmOrder) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !cancelling) setConfirmOrder(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmOrder, cancelling]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadOrders(email);
  };

  const handleConfirmCancel = async () => {
    if (!confirmOrder || cancelling) return;
    setCancelling(true);
    try {
      const res = await fetch('/api/cancel-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: confirmOrder.name,
          email: confirmOrder.email || activeEmail,
          reason: 'Cancelled by customer from Orders list',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || 'Could not cancel this order.', 'error');
        setConfirmOrder(null);
        return;
      }

      // Immediately update the order in the list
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

  return (
    <div className="container-k">
      <div className="mx-auto max-w-3xl">
        <PageHeader
          title="My Orders"
          subtitle="Track your shipments or cancel eligible orders with one click."
        />

        {/* Clear indicator of which email's orders are shown + Refresh & Switch */}
        {activeEmail && !showEmailForm && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-soft/50 px-4 py-3 text-xs">
            <span className="text-muted">
              Showing orders for <span className="font-semibold text-ink">{activeEmail}</span>
            </span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                disabled={loading}
                onClick={() => loadOrders(activeEmail)}
                className="cursor-pointer font-semibold text-ink hover:text-primary"
              >
                {loading ? 'Refreshing…' : '↻ Refresh'}
              </button>
              <button
                type="button"
                onClick={() => setShowEmailForm(true)}
                className="cursor-pointer font-semibold text-primary hover:underline"
              >
                Switch email
              </button>
            </div>
          </div>
        )}

        {/* Only shown if not signed in / no saved email yet (or when clicking Switch) */}
        {showEmailForm && (
          <div className="mb-8 rounded-2xl border border-line bg-soft/40 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink">
                {activeEmail ? 'Check orders for another email' : 'Sign in or enter your checkout email once'}
              </p>
              {activeEmail && (
                <button
                  type="button"
                  onClick={() => setShowEmailForm(false)}
                  className="cursor-pointer text-xs font-medium text-muted hover:text-ink"
                >
                  Cancel
                </button>
              )}
            </div>
            <form
              onSubmit={handleSearchSubmit}
              noValidate
              className="mt-3 flex flex-col gap-2.5 sm:flex-row"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Enter your checkout email"
                aria-label="Checkout email"
                className={`input flex-1 bg-white ${error ? 'input-error' : ''}`}
              />
              <button type="submit" disabled={loading} className="btn-dark shrink-0 px-6">
                {loading ? 'Loading…' : 'Show My Orders'}
              </button>
            </form>
            {!user && (
              <p className="mt-3 text-xs text-muted">
                Or{' '}
                <Link to="/auth" className="font-semibold text-primary hover:underline">
                  sign in with Join KLOTH
                </Link>{' '}
                so your orders always appear automatically without typing your email.
              </p>
            )}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 text-sm text-primary"
          >
            {error}
          </div>
        )}

        {/* Single-Column Vertical Order List */}
        {loading ? (
          <div className="py-16 text-center text-sm text-muted">Loading your orders…</div>
        ) : !hasLoaded ? (
          <EmptyState
            title="View your kloth orders"
            message="Enter the email you used at checkout above to see your orders, live tracking, and one-click cancellation."
          />
        ) : orders.length === 0 ? (
          <EmptyState
            title="No orders found"
            message={`We couldn't find any orders for ${activeEmail}. Double-check the email used at checkout or start shopping.`}
            actionLabel="Go to Shop"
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
