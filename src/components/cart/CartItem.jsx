import { useState } from 'react';
import { Link } from 'react-router-dom';
import QuantitySelector from '../product/QuantitySelector';
import { TrashIcon } from '../ui/Icons';
import { MAX_QTY } from '../../context/CartContext';
import { formatPrice } from '../../utils/formatPrice';

export default function CartItem({ item, onQuantityChange, onRemove }) {
  const [disposing, setDisposing] = useState(false);

  const handleDispose = () => {
    if (disposing) return;
    setDisposing(true);
    setTimeout(() => onRemove(item), 340);
  };

  return (
    <li className={`flex gap-4 py-6 ${disposing ? 'cart-dispose-row' : ''}`}>
      <Link to={`/product/${item.productId}`} className="h-28 w-24 shrink-0 overflow-hidden rounded-lg bg-soft sm:h-32 sm:w-28">
        <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/product/${item.productId}`} className="block truncate font-medium hover:text-primary">
              {item.name}
            </Link>
            <p className="mt-1 text-sm text-muted">
              Size: {item.size}
              {item.color ? ` · Color: ${item.color}` : ''}
            </p>
            <p className="mt-1 text-sm text-muted">{formatPrice(item.price)} each</p>
          </div>
          <p className="shrink-0 font-semibold">{formatPrice(item.price * item.quantity)}</p>
        </div>
        <div className="mt-auto flex items-center justify-between pt-3">
          <QuantitySelector size="sm" value={item.quantity} max={MAX_QTY} onChange={(q) => onQuantityChange(item.key, q)} />
          <button
            type="button"
            onClick={handleDispose}
            disabled={disposing}
            className={`group/trash inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-muted transition-colors hover:bg-primary/5 hover:text-primary ${
              disposing ? 'trash-disposing text-primary' : ''
            }`}
          >
            <TrashIcon className="h-4 w-4" />
            <span>{disposing ? 'Removing…' : 'Remove'}</span>
          </button>
        </div>
      </div>
    </li>
  );
}
