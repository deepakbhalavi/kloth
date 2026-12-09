import { Link } from 'react-router-dom';
import { formatPrice } from '../../utils/formatPrice';

export default function ProductCard({ product, side = 'left', tall = false }) {
  const isRight = side === 'right';
  const sideLabel = product.userListed
    ? 'NEW ARRIVAL'
    : product.featured
      ? `BEST SELLER · ${product.category.toUpperCase()}`
      : product.category.toUpperCase();

  return (
    <Link
      to={`/product/${product.id}`}
      className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
    >
      <div className={`relative flex items-start gap-3 sm:gap-4 ${isRight ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Vertical editorial side label */}
        <span
          className={`hidden shrink-0 pt-2 text-[10px] font-semibold tracking-[0.26em] uppercase select-none sm:block ${
            product.featured || product.userListed ? 'text-primary' : 'text-muted'
          }`}
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          {sideLabel}
        </span>

        {/* Soft architectural backdrop + framed garment */}
        <div className="relative flex-1">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 top-8 rounded-xl bg-[#EEF2F3] transition-colors duration-300 group-hover:bg-[#F8EAE8]"
          />
          <div
            className={`relative mx-auto w-[88%] overflow-hidden rounded-xl bg-white shadow-xs transition-transform duration-500 group-hover:-translate-y-1.5 group-hover:shadow-md ${
              tall ? 'aspect-[3/4]' : 'aspect-[4/4.3]'
            }`}
          >
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            />
            {product.userListed && (
              <span className="absolute top-3 left-3 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase text-white shadow-xs">
                New
              </span>
            )}
          </div>
          <div className="h-5" />
        </div>
      </div>

      {/* Minimal editorial title + price */}
      <div className={`mt-4 flex items-baseline justify-between gap-4 ${isRight ? 'sm:pr-7' : 'sm:pl-7'}`}>
        <div className="min-w-0">
          <h3 className="relative inline-block truncate text-base font-medium tracking-tight text-ink sm:text-lg">
            {product.name}
            <span className="block h-[1.5px] max-w-0 bg-ink transition-all duration-300 group-hover:max-w-full" />
          </h3>
          <p className="mt-0.5 text-xs text-muted sm:hidden">{product.category}</p>
        </div>
        <p className="shrink-0 text-sm font-semibold text-ink sm:text-base">{formatPrice(product.price)}</p>
      </div>
    </Link>
  );
}
