// Shared pricing & coupon rules so Product Details, Cart and Checkout always agree.
export const FREE_SHIPPING_THRESHOLD = 1999;
export const SHIPPING_FEE = 99;

export const COUPONS = [
  {
    code: 'WELCOME10',
    title: 'Flat 10% Off',
    description: '10% off on your order, no minimum spend.',
    type: 'percent',
    value: 10,
    minSubtotal: 0,
  },
  {
    code: 'KLOTH20',
    title: '20% Off Orders ₹1,999+',
    description: 'Save 20% when your bag reaches ₹1,999 or more.',
    type: 'percent',
    value: 20,
    minSubtotal: 1999,
  },
  {
    code: 'KLOTH150',
    title: 'Flat ₹150 Off',
    description: 'Instant ₹150 off on orders ₹999 and above.',
    type: 'flat',
    value: 150,
    minSubtotal: 999,
  },
];

export function evaluateCoupon(code, subtotal) {
  const clean = (code || '').trim().toUpperCase();
  if (!clean) return { valid: false, error: 'Please enter a coupon code.' };
  const coupon = COUPONS.find((c) => c.code === clean);
  if (!coupon) return { valid: false, error: `"${clean}" is not a valid coupon code.` };
  if (subtotal < coupon.minSubtotal) {
    return {
      valid: false,
      coupon,
      error: `${coupon.code} requires a minimum order of ₹${coupon.minSubtotal.toLocaleString('en-IN')}.`,
    };
  }
  const discount =
    coupon.type === 'percent'
      ? Math.round((subtotal * coupon.value) / 100)
      : Math.min(subtotal, coupon.value);
  return { valid: true, coupon, discount };
}

export function getTotals(subtotal, couponCode = '') {
  const check = couponCode ? evaluateCoupon(couponCode, subtotal) : null;
  const discount = check?.valid ? check.discount : 0;
  const afterDiscount = Math.max(0, subtotal - discount);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  return {
    subtotal,
    discount,
    appliedCoupon: check?.valid ? check.coupon : null,
    couponNotice: couponCode && check && !check.valid ? check.error : '',
    shipping,
    total: afterDiscount + shipping,
  };
}
