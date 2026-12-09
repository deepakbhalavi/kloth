import { useState } from 'react';
import { Link } from 'react-router-dom';
import FormField from '../components/ui/FormField';
import { CheckIcon } from '../components/ui/Icons';
import PageHeader from '../components/ui/PageHeader';
import { useToast } from '../context/ToastContext';

const REQUEST_TYPES = [
  { id: 'cancel', label: 'Cancel Order' },
  { id: 'return', label: 'Return / Exchange' },
  { id: 'track', label: 'Track / Help' },
];

const WHATSAPP_NUMBER = '917972341610';
const SUPPORT_EMAIL = 'kloth@gmail.com';

const EMPTY = { orderId: '', name: '', email: '', contact: '', reason: '' };

export default function Support() {
  const { showToast } = useToast();
  const [type, setType] = useState('cancel');
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [cancelSuccess, setCancelSuccess] = useState(null);

  const set = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
    if (cancelError) setCancelError('');
  };

  const switchType = (next) => {
    setType(next);
    setErrors({});
    setCancelError('');
    setCancelSuccess(null);
  };

  const validateInstantCancel = () => {
    const e = {};
    if (!values.orderId.trim()) e.orderId = 'Please enter your Order ID (e.g. #1001 or #GNX39GPKH).';
    const email = values.email.trim();
    if (!email) e.email = 'Please enter the email you used at checkout.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter a valid email address.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateMessage = () => {
    const e = {};
    if (!values.orderId.trim()) e.orderId = 'Please enter your Order ID (from your confirmation email).';
    if (!values.name.trim()) e.name = 'Please enter your name.';
    if (!values.contact.trim() && !values.email.trim()) e.contact = 'Please enter your phone number or email.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleInstantCancel = async (e) => {
    e.preventDefault();
    setCancelError('');
    setCancelSuccess(null);
    if (!validateInstantCancel()) return;

    setCancelling(true);
    try {
      const res = await fetch('/api/cancel-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: values.orderId.trim(),
          email: values.email.trim(),
          reason: values.reason.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setCancelError(data.error || 'Could not cancel this order automatically. Please use WhatsApp below.');
        return;
      }
      setCancelSuccess(data);
      setValues(EMPTY);
      showToast(`Order ${data.orderName || ''} cancelled`);
    } catch {
      setCancelError('Network error while cancelling. Please use WhatsApp support below.');
    } finally {
      setCancelling(false);
    }
  };

  const buildMessage = () => {
    const typeLabel = REQUEST_TYPES.find((r) => r.id === type)?.label || 'Order Support';
    const lines = [
      `Hi kloth team,`,
      ``,
      `Request: ${typeLabel}`,
      `Order ID: ${values.orderId.trim()}`,
    ];
    if (values.name.trim()) lines.push(`Name: ${values.name.trim()}`);
    const contact = values.contact.trim() || values.email.trim();
    if (contact) lines.push(`Contact: ${contact}`);
    if (values.reason.trim()) lines.push(`Note: ${values.reason.trim()}`);
    return lines.join('\n');
  };

  const handleSend = (channel) => {
    if (type !== 'cancel' && !validateMessage()) return;
    if (type === 'cancel' && !values.orderId.trim()) {
      setErrors({ orderId: 'Please enter your Order ID.' });
      return;
    }
    const msg = buildMessage();
    const typeLabel = REQUEST_TYPES.find((r) => r.id === type)?.label || 'Order Support';

    if (channel === 'whatsapp') {
      window.open(
        `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`,
        '_blank',
        'noopener,noreferrer'
      );
      showToast('Opening WhatsApp with your request');
    } else {
      const subject = `${typeLabel} — Order ${values.orderId.trim()}`;
      window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}`;
      showToast('Opening email with your request');
    }
  };

  return (
    <div className="container-k">
      <PageHeader
        title="Order Support"
        subtitle="Cancel an order directly, request a return/exchange, or get help with delivery."
      />

      <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
        <div className="rounded-2xl border border-line bg-white p-6 sm:p-8">
          {/* Request type switcher */}
          <div className="mb-6">
            <p className="mb-2 text-sm font-medium">What do you need help with?</p>
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Support request type">
              {REQUEST_TYPES.map((r) => {
                const active = r.id === type;
                return (
                  <button
                    key={r.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => switchType(r.id)}
                    className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                      active
                        ? 'border-ink bg-ink text-white'
                        : 'border-line bg-white text-ink hover:border-ink'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          {cancelSuccess && (
            <div
              role="status"
              className="auth-form-swap mb-6 flex items-start gap-3 rounded-xl border border-ink/15 bg-soft p-4 text-sm"
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                <CheckIcon className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="font-bold text-ink">Order {cancelSuccess.orderName} Cancelled</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{cancelSuccess.message}</p>
              </div>
            </div>
          )}

          {cancelError && (
            <div
              role="alert"
              className="auth-form-swap mb-6 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 text-sm text-primary"
            >
              {cancelError}
            </div>
          )}

          {type === 'cancel' ? (
            <form onSubmit={handleInstantCancel} noValidate className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField
                  label="Order ID"
                  required
                  error={errors.orderId}
                  hint="e.g. #1001 or #GNX39GPKH from your email"
                >
                  <input
                    className="input"
                    value={values.orderId}
                    onChange={set('orderId')}
                    placeholder="#1001"
                  />
                </FormField>

                <FormField
                  label="Checkout email"
                  required
                  error={errors.email}
                  hint="Must match the email used when ordering"
                >
                  <input
                    className="input"
                    type="email"
                    autoComplete="email"
                    value={values.email}
                    onChange={set('email')}
                    placeholder="you@example.com"
                  />
                </FormField>
              </div>

              <FormField label="Reason for cancelling" hint="Optional">
                <textarea
                  className="input min-h-24 resize-y"
                  value={values.reason}
                  onChange={set('reason')}
                  placeholder="e.g. Ordered wrong size, want to change color…"
                />
              </FormField>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button type="submit" disabled={cancelling} className="btn-primary px-7 py-3.5">
                  {cancelling ? 'Cancelling Order…' : 'Cancel Order Now'}
                </button>
                <button
                  type="button"
                  onClick={() => handleSend('whatsapp')}
                  className="btn-outline px-5 py-3.5"
                >
                  Or Cancel via WhatsApp
                </button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend('whatsapp');
              }}
              noValidate
              className="space-y-5"
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField
                  label="Order ID"
                  required
                  error={errors.orderId}
                  hint="Found in your Shopify confirmation email"
                >
                  <input
                    className="input"
                    value={values.orderId}
                    onChange={set('orderId')}
                    placeholder="#1001"
                  />
                </FormField>

                <FormField label="Your name" required error={errors.name}>
                  <input
                    className="input"
                    value={values.name}
                    onChange={set('name')}
                    placeholder="Full name"
                    autoComplete="name"
                  />
                </FormField>
              </div>

              <FormField label="Phone number or email" required error={errors.contact}>
                <input
                  className="input"
                  value={values.contact}
                  onChange={set('contact')}
                  placeholder="10-digit mobile number or email used at checkout"
                />
              </FormField>

              <FormField label="Details" hint="Optional">
                <textarea
                  className="input min-h-24 resize-y"
                  value={values.reason}
                  onChange={set('reason')}
                  placeholder="Tell us how we can help"
                />
              </FormField>

              <div className="flex flex-wrap gap-3 pt-1">
                <button type="submit" className="btn-primary px-7 py-3.5">
                  Send via WhatsApp →
                </button>
                <button
                  type="button"
                  onClick={() => handleSend('email')}
                  className="btn-outline px-6 py-3.5"
                >
                  Send via Email
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Policy & Direct Contact Sidebar */}
        <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-2xl border border-line bg-soft/60 p-6">
            <h2 className="text-base font-bold text-ink">Cancellation & Return Policy</h2>
            <ul className="mt-4 space-y-3 text-sm text-muted">
              <li>
                <span className="font-semibold text-ink">Instant online cancel:</span> Available within 4 hours of
                ordering (before printing starts).
              </li>
              <li>
                <span className="font-semibold text-ink">15-day returns:</span> Easy exchanges or returns on unworn
                items with tags intact.
              </li>
              <li>
                <span className="font-semibold text-ink">Prepaid refunds:</span> Automatically refunded to your
                original UPI/card within 5–7 business days.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-line bg-white p-6 text-sm">
            <h3 className="font-bold text-ink">Direct Support</h3>
            <p className="mt-2 text-muted">
              WhatsApp / Call:{' '}
              <a href="tel:7972341610" className="font-semibold text-ink hover:text-primary">
                7972341610
              </a>
            </p>
            <p className="mt-1 text-muted">
              Email:{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-ink hover:text-primary">
                {SUPPORT_EMAIL}
              </a>
            </p>
            <Link to="/orders" className="mt-4 inline-block text-xs font-semibold text-primary hover:underline">
              ← Back to My Orders
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
