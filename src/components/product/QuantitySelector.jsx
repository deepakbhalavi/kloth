export default function QuantitySelector({ value, onChange, min = 1, max = 10, size = 'md', label = 'Quantity' }) {
  const h = size === 'sm' ? 'h-9' : 'h-11';
  const w = size === 'sm' ? 'w-9' : 'w-11';
  return (
    <div className={`inline-flex items-center rounded-lg border border-line ${h}`} role="group" aria-label={label}>
      <button
        type="button"
        className={`${w} h-full cursor-pointer text-lg disabled:cursor-not-allowed disabled:text-line`}
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label="Decrease quantity"
      >
        −
      </button>
      <span className="w-8 text-center text-sm font-medium" aria-live="polite">{value}</span>
      <button
        type="button"
        className={`${w} h-full cursor-pointer text-lg disabled:cursor-not-allowed disabled:text-line`}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label="Increase quantity"
      >
        +
      </button>
    </div>
  );
}
