import { useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/ui/EmptyState';
import PageHeader from '../components/ui/PageHeader';
import { useToast } from '../context/ToastContext';
import { SHOPIFY_CONFIG, getRecentOrders } from '../services/storeService';
import { formatPrice } from '../utils/formatPrice';

const STEPS = [
  { step: '01', title: 'Order Confirmed', desc: 'Confirmation email sent with your Order ID.' },
  { step: '02', title: 'Printed & Packed', desc: 'Freshly printed and quality-checked by kloth.' },
  { step: '03', title: 'Shipped', desc: 'Live courier tracking link emailed & SMSed to you.' },
  { step: '04', title: 'Delivered', desc: 'Arrives at your doorstep in 3–5 business days.' },
];

export default function Orders() {
  const { showToast } = useToast();
  const [recent] = useState(() => getRecentOrders());
  const [orderId, setOrderId] = useState('');
  const [error, setError] = useState('');

  const handleWhatsAppTrack = (e) => {
    e.preventDefault();
    const clean = orderId.trim();
    if (!clean) {
      setError('Please enter your Order ID (e.g. #1001 or #GNX39GPKH).');
      return;
    }
    setError('');
    const msg = `Hi kloth team, please share the live shipment tracking update for my Order ID: ${clean}`;
    window.open(
      `https://wa.me/917972341610?text=${encodeURIComponent(msg)}`,
      '_blank',
      'noopener,noreferrer'
    );
    showToast('Opening WhatsApp for tracking update');
  };

  return (
    <div className="container-k">
      <PageHeader
        title="Orders & Tracking"
        subtitle="View your confirmed kloth orders, invoices, and live courier shipment tracking."
      />

      {/* Top 2-column Tracking Hub */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Live Shopify Order History & Courier Tracking */}
        <div className="relative overflow-hidden rounded-2xl bg-primary p-7 text-white sm:p-9 lg:col-span-7">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-white/10 blur-3xl"
          />
          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-[0.18em] uppercase">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" aria-hidden />
              Live Shipment Status
            </span>
            <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
              Track all your kloth orders
            </h2>
            <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-white/85">
              Sign in with the email you used at checkout (instant 6-digit code — no password needed) to view every
              order, status, invoice, and live courier tracking link.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href={SHOPIFY_CONFIG.accountUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-white group px-6 py-3 shadow-sm"
              >
                View Live Orders & Tracking
                <span className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden>
                  ↗
                </span>
              </a>
              <Link
                to="/support"
                className="btn border border-white/35 bg-white/10 px-5 py-3 text-white hover:bg-white/20"
              >
                Cancel / Return Help
              </Link>
            </div>
          </div>
        </div>

        {/* Quick Track by Order ID */}
        <div className="flex flex-col justify-between rounded-2xl border border-line bg-white p-7 sm:p-8 lg:col-span-5">
          <div>
            <p className="text-xs font-bold tracking-[0.18em] uppercase text-primary">Quick Track</p>
            <h2 className="mt-2 text-xl font-bold tracking-tight">Have an Order ID?</h2>
            <p className="mt-2 text-sm text-muted">
              Enter your Order ID from your confirmation email to get a direct WhatsApp tracking update from our team.
            </p>

            <form onSubmit={handleWhatsAppTrack} noValidate className="mt-5 space-y-3">
              <input
                type="text"
                value={orderId}
                onChange={(e) => {
                  setOrderId(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Order ID (e.g. #1001 or #GNX39GPKH)"
                aria-label="Order ID"
                className={`input ${error ? 'input-error' : ''}`}
              />
              {error && (
                <p className="text-xs text-primary" role="alert">
                  {error}
                </p>
              )}
              <button type="submit" className="btn-dark w-full py-3">
                Get Tracking on WhatsApp →
              </button>
            </form>
          </div>
          <p className="mt-4 text-xs text-muted">
            Support: <a href="tel:7972341610" className="font-semibold text-ink hover:text-primary">7972341610</a> ·{' '}
            <a href="mailto:kloth@gmail.com" className="font-semibold text-ink hover:text-primary">kloth@gmail.com</a>
          </p>
        </div>
      </div>

      {/* 4-Step Shipment Journey */}
      <section className="mt-12">
        <h2 className="text-sm font-bold tracking-[0.16em] uppercase text-muted">How your order ships</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <div key={s.step} className="rounded-2xl border border-line bg-soft/40 p-5">
              <span className="font-mono text-xs font-bold text-primary">{s.step}</span>
              <h3 className="mt-2 text-sm font-bold text-ink">{s.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Orders Started From This Device */}
      <section className="mt-14">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Recent Orders on This Device</h2>
            <p className="mt-1 text-xs text-muted sm:text-sm">
              Orders you started from this browser. Open live Shopify tracking for real-time courier updates.
            </p>
          </div>
          <Link to="/shop" className="text-sm font-medium text-primary hover:underline">
            Continue shopping →
          </Link>
        </div>

        {recent.length === 0 ? (
          <EmptyState
            title="No recent orders on this device"
            message="Once you place an order, it will appear here along with quick links to track your shipment."
            actionLabel="Start Shopping"
            actionTo="/shop"
          />
        ) : (
          <ul className="space-y-4">
            {recent.map((order) => (
              <li
                key={order.id}
                className="rounded-2xl border border-line bg-white p-5 transition-shadow hover:shadow-xs sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                      {order.source === 'shopify' ? 'Shopify Order' : 'Demo Order'}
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
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-bold text-ink">{formatPrice(order.total)}</span>
                    {order.source === 'shopify' && (
                      <a
                        href={SHOPIFY_CONFIG.accountUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Track Shipment ↗
                      </a>
                    )}
                    <Link to="/support" className="text-xs font-medium text-muted hover:text-ink">
                      Cancel / Help
                    </Link>
                  </div>
                </div>

                <ul className="mt-4 divide-y divide-line">
                  {order.items.map((item, idx) => (
                    <li key={`${order.id}-${idx}`} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-16 w-14 shrink-0 rounded-lg bg-soft object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        {item.productId ? (
                          <Link
                            to={`/product/${item.productId}`}
                            className="block truncate text-sm font-semibold text-ink hover:text-primary"
                          >
                            {item.name}
                          </Link>
                        ) : (
                          <p className="truncate text-sm font-semibold text-ink">{item.name}</p>
                        )}
                        <p className="mt-0.5 text-xs text-muted">
                          Size: {item.size}
                          {item.color ? ` · Color: ${item.color}` : ''} · Qty: {item.quantity}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-ink">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
