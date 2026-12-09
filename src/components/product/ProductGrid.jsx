import { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import ProductCard from './ProductCard';

function DiscountNewsletterBlock() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const clean = email.trim();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setEmail('');
    showToast('Subscribed! Watch our marquee for drop codes.');
  };

  return (
    <div className="flex flex-col justify-center rounded-2xl bg-[#EEF2F3]/60 p-7 sm:p-8">
      <span className="block h-[1.5px] w-10 bg-primary" aria-hidden />
      <h3 className="mt-5 text-2xl font-medium tracking-tight text-ink sm:text-3xl">
        get <span className="font-bold text-primary">10%</span> discount
      </h3>
      <p className="mt-3 max-w-xs text-xs leading-relaxed text-muted sm:text-sm">
        Get notified about seasonal drops, limited runs, and upcoming sale codes. No spam, we promise.
      </p>
      <form onSubmit={handleSubmit} noValidate className="mt-6">
        <div className="flex items-center border-b border-ink/25 pb-2 transition-colors focus-within:border-ink">
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError('');
            }}
            placeholder="Enter your email address"
            aria-label="Email address for discount updates"
            className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted/70"
          />
          <button
            type="submit"
            aria-label="Subscribe"
            className="ml-2 cursor-pointer text-lg text-ink transition-transform duration-200 hover:translate-x-1 hover:text-primary"
          >
            →
          </button>
        </div>
        {error && (
          <p className="mt-2 text-xs text-primary" role="alert">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}

export default function ProductGrid({ products, showDiscountBlock = false }) {
  return (
    <div className="grid grid-cols-1 items-start gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-9 lg:gap-y-14">
      {products.map((product, idx) => (
        <div key={product.id} className={idx % 3 === 1 ? 'lg:mt-8' : ''}>
          <ProductCard product={product} side={idx % 3 === 2 ? 'right' : 'left'} />
        </div>
      ))}
      {showDiscountBlock && (
        <div className={products.length % 3 === 1 ? 'lg:mt-8' : ''}>
          <DiscountNewsletterBlock />
        </div>
      )}
    </div>
  );
}
