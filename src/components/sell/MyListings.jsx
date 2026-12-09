import { Link } from 'react-router-dom';
import EmptyState from '../ui/EmptyState';
import { TrashIcon } from '../ui/Icons';
import { formatPrice } from '../../utils/formatPrice';

export default function MyListings({ listings, onDelete }) {
  if (listings.length === 0) {
    return (
      <EmptyState
        title="No listings yet"
        message="Items you list for sale will appear here. Use the form above to create your first listing."
      />
    );
  }

  return (
    <ul className="divide-y divide-line rounded-xl border border-line" data-testid="my-listings">
      {listings.map((p) => (
        <li key={p.id} className="flex items-center gap-4 p-4">
          <Link to={`/product/${p.id}`} className="h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-soft">
            <img src={p.image} alt={p.name} className="h-full w-full object-cover" />
          </Link>
          <div className="min-w-0 flex-1">
            <Link to={`/product/${p.id}`} className="block truncate font-medium hover:text-primary">{p.name}</Link>
            <p className="mt-0.5 text-sm text-muted">
              {p.category} · {formatPrice(p.price)}
            </p>
            <p className="mt-0.5 text-xs text-muted">Sizes: {p.sizes.join(', ')}</p>
          </div>
          <button
            type="button"
            onClick={() => onDelete(p)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm text-ink hover:border-primary hover:text-primary"
            aria-label={`Delete ${p.name}`}
          >
            <TrashIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Delete</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
