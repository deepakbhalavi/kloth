import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getCart, getSavedCoupon, saveCart, saveCoupon } from '../services/storeService';
import { evaluateCoupon } from '../utils/pricing';

const CartContext = createContext(null);
export const MAX_QTY = 10;

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => getCart());
  const [couponCode, setCouponCode] = useState(() => getSavedCoupon());
  const [cartPulse, setCartPulse] = useState(0);

  useEffect(() => {
    try {
      saveCart(items);
    } catch (e) {
      console.error(e);
    }
  }, [items]);

  useEffect(() => {
    try {
      saveCoupon(couponCode);
    } catch (e) {
      console.error(e);
    }
  }, [couponCode]);

  // Keep in sync if a listing is deleted (the service also updates the stored cart).
  const reload = () => setItems(getCart());

  const addItem = (product, size, quantity = 1, extra = {}) => {
    setCartPulse((p) => p + 1);
    const color = extra.color || '';
    const variantId = extra.variantId || '';
    const itemImage = extra.image || product.image;
    const itemPrice = typeof extra.price === 'number' ? extra.price : product.price;
    setItems((prev) => {
      const key = `${product.id}-${color}-${size}`;
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key ? { ...i, quantity: Math.min(MAX_QTY, i.quantity + quantity) } : i
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          source: product.source || 'local',
          variantId,
          color,
          name: product.name,
          price: itemPrice,
          image: itemImage,
          size,
          quantity: Math.min(MAX_QTY, quantity),
        },
      ];
    });
  };

  const updateQuantity = (key, quantity) =>
    setItems((prev) =>
      prev.map((i) =>
        i.key === key ? { ...i, quantity: Math.max(1, Math.min(MAX_QTY, quantity)) } : i
      )
    );

  const removeItem = (key) => setItems((prev) => prev.filter((i) => i.key !== key));

  const clearCart = () => {
    setItems([]);
    setCouponCode('');
  };

  const applyCoupon = (code, overrideSubtotal) => {
    const clean = (code || '').trim().toUpperCase();
    const sub =
      typeof overrideSubtotal === 'number'
        ? overrideSubtotal
        : items.reduce((s, i) => s + i.price * i.quantity, 0);
    const res = evaluateCoupon(clean, sub);
    if (!res.valid && !res.coupon) {
      return res;
    }
    // Save even if minSubtotal isn't reached yet when applied from a product page
    setCouponCode(clean);
    return res;
  };

  const removeCoupon = () => setCouponCode('');

  const value = useMemo(() => {
    const count = items.reduce((n, i) => n + i.quantity, 0);
    const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    return {
      items,
      count,
      subtotal,
      couponCode,
      cartPulse,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      applyCoupon,
      removeCoupon,
      reload,
    };
  }, [items, couponCode, cartPulse]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
