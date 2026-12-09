import { CloseIcon, SearchIcon } from './Icons';

export default function SearchBar({
  value,
  onChange,
  placeholder = 'Search clothes, tees, shirts…',
  className = '',
  id,
}) {
  return (
    <label
      className={`group relative flex items-center rounded-full border border-transparent bg-soft/90 transition-all duration-250 hover:bg-soft focus-within:border-primary/50 focus-within:bg-white focus-within:shadow-sm focus-within:ring-4 focus-within:ring-primary/10 ${className}`}
    >
      <span className="sr-only">Search</span>
      <SearchIcon className="pointer-events-none ml-3.5 h-4 w-4 shrink-0 text-muted transition-all duration-200 group-focus-within:scale-105 group-focus-within:text-primary" />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent py-2.5 pr-9 pl-2.5 text-sm text-ink outline-none placeholder:text-muted/80"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-soft hover:text-primary"
        >
          <CloseIcon className="h-3.5 w-3.5" />
        </button>
      )}
    </label>
  );
}
