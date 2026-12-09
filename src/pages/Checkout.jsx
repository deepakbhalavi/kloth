import { useState } from 'react';
import { Link } from 'react-router-dom';
import OrderSummary from '../components/cart/OrderSummary';
import EmptyState from '../components/ui/EmptyState';
import FormField from '../components/ui/FormField';
import PageHeader from '../components/ui/PageHeader';
import { CartIcon, CheckIcon } from '../components/ui/Icons';
import { useCart } from '../context/CartContext';
import { placeOrder } from '../services/storeService';
import { formatPrice } from '../utils/formatPrice';
import { getTotals } from '../utils/pricing';
import { INDIAN_STATES, validateAddress } from '../utils/validation';

const EMPTY = { fullName: '', phone: '', email: '', address1: '', address2: '', city: '', state: '', pincode: '' };

export default function Checkout() {
  const { items, subtotal, couponCode, clearCart } = useCart();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState(null);

  const set = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validateAddress(values);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = document.querySelector('[aria-invalid="true"]');
      first?.focus();
      return;
    }
    setSubmitting(true);
    const result = await placeOrder({ address: values, items, total: getTotals(subtotal, couponCode).total });
    clearCart();
    setOrder(result);
    setSubmitting(false);
    window.scrollTo(0, 0);
  };

  if (order) {
    return (
      <div className="container-k py-16 sm:py-24">
        <div className="mx-auto max-w-lg text-center" data-testid="order-success">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary text-white">
            <CheckIcon className="h-8 w-8" />
          </div>
          <h1 className="mt-6 text-3xl font-bold tracking-tight">Order placed!</h1>
          <p className="mt-3 text-muted">
            Thank you, {order.address.fullName.split(' ')[0]}. Your order <span className="font-semibold text-ink">#{order.orderId}</span> has been placed.
          </p>
          <div className="mt-8 rounded-xl border border-line p-5 text-left text-sm">
            <p className="font-medium">Delivering to</p>
            <p className="mt-1 text-muted">
              {order.address.address1}
              {order.address.address2 && `, ${order.address.address2}`}, {order.address.city}, {order.address.state} – {order.address.pincode}
            </p>
            <p className="mt-4 flex justify-between border-t border-line pt-4">
              <span className="font-medium">Total (Cash on Delivery)</span>
              <span className="font-bold">{formatPrice(order.total)}</span>
            </p>
          </div>
          <p className="mt-4 text-xs text-muted">This is a demo store. No payment was taken and no order will be shipped.</p>
          <Link to="/shop" className="btn-primary mt-8">Continue shopping</Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-k">
        <PageHeader title="Checkout" />
        <EmptyState
          icon={<CartIcon className="h-6 w-6" />}
          title="Your cart is empty"
          message="Add something to your cart before checking out."
          actionLabel="Go to Shop"
          actionTo="/shop"
        />
      </div>
    );
  }

  return (
    <div className="container-k">
      <PageHeader title="Checkout" subtitle="Enter your delivery address to place your order." />
      <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
        <form onSubmit={handleSubmit} noValidate className="space-y-8">
          <section>
            <h2 className="mb-4 text-lg font-semibold">Contact</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Full name" required error={errors.fullName} className="sm:col-span-2">
                <input className="input" value={values.fullName} onChange={set('fullName')} autoComplete="name" />
              </FormField>
              <FormField label="Mobile number" required error={errors.phone}>
                <input className="input" type="tel" inputMode="numeric" maxLength={10} value={values.phone} onChange={set('phone')} autoComplete="tel-national" placeholder="10-digit number" />
              </FormField>
              <FormField label="Email" error={errors.email} hint="Optional, for order updates">
                <input className="input" type="email" value={values.email} onChange={set('email')} autoComplete="email" />
              </FormField>
            </div>
          </section>

          <section>
            <h2 className="mb-4 text-lg font-semibold">Delivery address</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="House no., building, street" required error={errors.address1} className="sm:col-span-2">
                <input className="input" value={values.address1} onChange={set('address1')} autoComplete="address-line1" />
              </FormField>
              <FormField label="Area, landmark" className="sm:col-span-2" hint="Optional">
                <input className="input" value={values.address2} onChange={set('address2')} autoComplete="address-line2" />
              </FormField>
              <FormField label="City" required error={errors.city}>
                <input className="input" value={values.city} onChange={set('city')} autoComplete="address-level2" />
              </FormField>
              <FormField label="PIN code" required error={errors.pincode}>
                <input className="input" inputMode="numeric" maxLength={6} value={values.pincode} onChange={set('pincode')} autoComplete="postal-code" />
              </FormField>
              <FormField label="State" required error={errors.state} className="sm:col-span-2">
                <select className="input" value={values.state} onChange={set('state')} autoComplete="address-level1">
                  <option value="">Select state</option>
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </FormField>
            </div>
          </section>

          <section className="rounded-xl border border-line p-5">
            <h2 className="text-lg font-semibold">Payment</h2>
            <p className="mt-1 text-sm text-muted">
              Cash on Delivery (demo). No card or UPI details are collected.
            </p>
          </section>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5 sm:w-auto sm:px-10">
            {submitting ? 'Placing order…' : 'Place Order'}
          </button>
        </form>

        <div className="lg:sticky lg:top-28 lg:self-start">
          <OrderSummary subtotal={subtotal}>
            <ul className="space-y-3 border-t border-line pt-4">
              {items.map((i) => (
                <li key={i.key} className="flex items-center gap-3 text-sm">
                  <img src={i.image} alt="" className="h-12 w-10 rounded-md bg-soft object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{i.name}</p>
                    <p className="text-xs text-muted">Size {i.size} · Qty {i.quantity}</p>
                  </div>
                  <span className="font-medium">{formatPrice(i.price * i.quantity)}</span>
                </li>
              ))}
            </ul>
          </OrderSummary>
        </div>
      </div>
    </div>
  );
}
