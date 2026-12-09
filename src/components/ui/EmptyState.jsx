import { Link } from 'react-router-dom';

export default function EmptyState({ title, message, actionLabel, actionTo, onAction, icon }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line px-6 py-14 text-center">
      {icon && <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-soft text-muted">{icon}</div>}
      <h3 className="text-lg font-semibold">{title}</h3>
      {message && <p className="mt-2 max-w-sm text-sm text-muted">{message}</p>}
      {actionLabel && actionTo && (
        <Link to={actionTo} className="btn-primary mt-6">
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionTo && (
        <button type="button" onClick={onAction} className="btn-outline mt-6">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
