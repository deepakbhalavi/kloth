import { useState } from 'react';
import { Link } from 'react-router-dom';
import FormField from '../components/ui/FormField';
import PageHeader from '../components/ui/PageHeader';
import { useToast } from '../context/ToastContext';

const REQUEST_TYPES = [
  { id: 'cancel', label: 'Cancel Order' },
  { id: 'return', label: 'Return / Exchange' },
  { id: 'track', label: 'Track / Help' },
];

const WHATSAPP_NUMBER = '917972341610';
const SUPPORT_EMAIL = 'kloth@gmail.com';

const EMPTY = { orderId: '', name: '', contact: '', reason: '' };

export default function Support() {
  const { showToast } = useToast();
  const [type, setType] = useState('cancel');
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});

  const set = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!values.orderId.trim()) e.orderId = 'Please enter your Order ID (from your confirmation email).';
    if (!values.name.trim()) e.name = 'Please enter your name.';
    if (!values.contact.trim()) e.contact = 'Please enter your phone number or email.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const buildMessage = () => {
    const typeLabel = REQUEST_TYPES.find((r) => r.id === type)?.label || 'Order Support';
    const lines = [
      `Hi kloth team,`,
      ``,
      `Request: ${typeLabel}`,
      `Order ID: ${values.orderId.trim()}`,
      `Name: ${values.name.trim()}`,
      `Contact: ${values.contact.trim()}`,
    ];
    if (values.reason.trim()) lines.push(`Note: ${values.reason.trim()}`);
    return lines.join('\n');
  };

  const handleSend = (channel) => {
    if (!validate()) return;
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
        subtitle="Cancel an order, request a return/exchange, or get help with delivery."
      />

      <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend('whatsapp');
          }}
          noValidate
          className="space-y-6 rounded-2xl border border-line bg-white p-6 sm:p-8"
        >
          {/* Request type switcher */}
          <div>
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
                    onClick={() => setType(r.id)}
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

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label="Order ID"
              required
              error={errors.orderId}
              hint="Found in your Shopify confirmation email (e.g. #1001 or #GNX39GPKH)"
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

          <FormField label="Reason / details" hint="Optional">
            <textarea
              className="input min-h-24 resize-y"
              value={values.reason}
              onChange={set('reason')}
              placeholder={
                type === 'cancel'
                  ? 'e.g. Ordered wrong size, want to change color…'
                  : 'Tell us how we can help'
              }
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

        {/* Policy & Direct Contact Sidebar */}
        <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-2xl border border-line bg-soft/60 p-6">
            <h2 className="text-base font-bold text-ink">Cancellation & Return Policy</h2>
            <ul className="mt-4 space-y-3 text-sm text-muted">
              <li>
                <span className="font-semibold text-ink">Cancel within 2 hours:</span> Orders can be cancelled before printing begins.
              </li>
              <li>
                <span className="font-semibold text-ink">15-day returns:</span> Easy exchanges or returns on unworn items with tags intact.
              </li>
              <li>
                <span className="font-semibold text-ink">Prepaid refunds:</span> Processed back to your original UPI/card within 5–7 business days.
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
            <Link to="/shop" className="mt-4 inline-block text-xs font-semibold text-primary hover:underline">
              ← Back to Shop
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
