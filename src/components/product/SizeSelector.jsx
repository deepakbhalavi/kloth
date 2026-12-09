export default function SizeSelector({ sizes, value, onChange, error }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">
        Size {value && <span className="text-muted">: {value}</span>}
      </legend>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-invalid={!!error}>
        {sizes.map((s) => {
          const selected = s === value;
          return (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(s)}
              className={`h-11 min-w-11 cursor-pointer rounded-lg border px-3 text-sm font-medium transition-colors ${
                selected
                  ? 'border-ink bg-ink text-white'
                  : `bg-white text-ink hover:border-ink ${error ? 'border-primary' : 'border-line'}`
              }`}
            >
              {s}
            </button>
          );
        })}
      </div>
      {error && <p className="mt-2 text-sm text-primary" role="alert">{error}</p>}
    </fieldset>
  );
}
