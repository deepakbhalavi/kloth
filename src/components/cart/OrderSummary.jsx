import { useState } from 'react';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { formatPrice } from '../../utils/formatPrice';
import { FREE_SHIPPING_THRESHOLD, getTotals } from '../../utils/pricing';

export default function OrderSummary({ subtotal, children }) {
  const { couponCode, applyCoupon, removeCoupon } = useCart();
  const { showToast } = useToast();
  const [input, setInput] = useState('');
  const [couponError, setCouponError] = useState('');

  const { discount, appliedCoupon, couponNotice, shipping, total } = getTotals(subtotal, couponCode);

  const handleApply = (e) => {
    e.preventDefault();
    setCouponError('');
    const res = applyCoupon(input, subtotal);
    if (!res.valid && !res.coupon) {
      setCouponError(res.error);
      return;
    }
    setInput('');
    if (res.valid) {
      showToast(`Coupon ${res.coupon.code} applied — you saved ${formatPrice(res.discount)}`);
    } else {
      setCouponError(res.error);
    }
  };

  return (
    <div className="rounded-xl border border-line bg-soft/60 p-6">
      <h2 className="text-lg font-semibold">Order summary</h2>

      {/* Coupon code box */}
      <div className="mt-4 border-b border-line pb-5">
        {couponCode ? (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/25 bg-white px-3.5 py-2.5 text-xs">
            <div className="min-w-0">
              <span className="font-bold tracking-wide text-primary">{couponCode}</span>
              {appliedCoupon ? (
                <p className="mt-0.5 text-muted">Saving {formatPrice(discount)}</p>
              ) : (
                <p className="mt-0.5 text-primary">{couponNotice}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                removeCoupon();
                setCouponError('');
                showToast('Coupon removed');
              }}
              className="shrink-0 cursor-pointer font-semibold text-muted hover:text-primary"
            >
              Remove
            </button>
          </div>
        ) : (
          <form onSubmit={handleApply} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => {
                setInput(e.target.value.toUpperCase());
                if (couponError) setCouponError('');
              }}
              placeholder="Enter coupon code"
              aria-label="Coupon code"
              className="input bg-white py-2 text-xs uppercase"
            />
            <button type="submit" className="btn-dark shrink-0 px-4 py-2 text-xs">
              Apply
            </button>
          </form>
        )}
        {couponError && (
          <p className="mt-1.5 text-xs text-primary" role="alert">
            {couponError}
          </p>
        )}
      </div>

      <dl className="mt-5 space-y-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted">Subtotal</dt>
          <dd className="font-medium" data-testid="subtotal">{formatPrice(subtotal)}</dd>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-primary">
            <dt>Discount ({appliedCoupon?.code})</dt>
            <dd className="font-semibold">−{formatPrice(discount)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-muted">Delivery</dt>
          <dd className="font-medium">{shipping === 0 ? 'Free' : formatPrice(shipping)}</dd>
        </div>
        {shipping > 0 && (
          <p className="text-xs text-muted">
            Add {formatPrice(FREE_SHIPPING_THRESHOLD - subtotal)} more for free delivery.
          </p>
        )}
        <div className="flex justify-between border-t border-line pt-3 text-base">
          <dt className="font-semibold">Total</dt>
          <dd className="font-bold" data-testid="total">{formatPrice(total)}</dd>
        </div>
      </dl>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}
