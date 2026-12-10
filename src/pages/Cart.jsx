import { useState } from 'react';
import { Link } from 'react-router-dom';
import CartItem from '../components/cart/CartItem';
import OrderSummary from '../components/cart/OrderSummary';
import EmptyState from '../components/ui/EmptyState';
import PageHeader from '../components/ui/PageHeader';
import { CartIcon } from '../components/ui/Icons';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { createShopifyCheckout, recordCheckoutOrder } from '../services/storeService';

export default function Cart() {
  const { user } = useAuth();
  const { items, count, subtotal, couponCode, updateQuantity, removeItem } = useCart();
  const { showToast } = useToast();
  const [redirecting, setRedirecting] = useState(false);

  const shopifyItems = items.filter((i) => i.variantId);
  const hasShopifyItems = shopifyItems.length > 0;

  const handleRemove = (item) => {
    removeItem(item.key);
    showToast(`Removed ${item.name} (${item.size})`);
  };

  const handleShopifyCheckout = async () => {
    setRedirecting(true);
    try {
      const checkoutUrl = await createShopifyCheckout(shopifyItems, couponCode, user?.email || '');
      recordCheckoutOrder({
        items: shopifyItems,
        total: shopifyItems.reduce((s, i) => s + i.price * i.quantity, 0),
        checkoutUrl,
        source: 'shopify',
      });
      window.location.href = checkoutUrl;
    } catch (err) {
      setRedirecting(false);
      showToast(err.message || 'Could not start Shopify checkout.', 'error');
    }
  };

  return (
    <div className="container-k">
      <PageHeader title="Your cart" subtitle={count ? `${count} item${count === 1 ? '' : 's'}` : undefined} />

      {items.length === 0 ? (
        <EmptyState
          icon={<CartIcon className="h-6 w-6" />}
          title="Your cart is empty"
          message="Looks like you haven't added anything yet. Explore the collection to find something you'll love."
          actionLabel="Start shopping"
          actionTo="/shop"
        />
      ) : (
        <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
          <ul className="divide-y divide-line border-y border-line">
            {items.map((item) => (
              <CartItem key={item.key} item={item} onQuantityChange={updateQuantity} onRemove={handleRemove} />
            ))}
          </ul>
          <div className="lg:sticky lg:top-28 lg:self-start">
            <OrderSummary subtotal={subtotal}>
              {hasShopifyItems ? (
                <>
                  <button
                    type="button"
                    disabled={redirecting}
                    onClick={handleShopifyCheckout}
                    className="btn-primary w-full py-3.5"
                  >
                    {redirecting ? 'Opening Shopify Checkout…' : 'Proceed to Checkout'}
                  </button>
                  <p className="mt-2 text-center text-[11px] text-muted">
                    Secure checkout powered by Shopify
                  </p>
                </>
              ) : (
                <Link to="/checkout" className="btn-primary w-full py-3.5">
                  Proceed to Checkout
                </Link>
              )}
              <Link to="/shop" className="mt-3 block text-center text-sm font-medium text-muted hover:text-primary">
                Continue shopping
              </Link>
            </OrderSummary>
          </div>
        </div>
      )}
    </div>
  );
}
