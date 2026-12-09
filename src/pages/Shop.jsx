import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductGrid from '../components/product/ProductGrid';
import EmptyState from '../components/ui/EmptyState';
import PageHeader from '../components/ui/PageHeader';
import SearchBar from '../components/ui/SearchBar';
import { SearchIcon } from '../components/ui/Icons';
import { CATEGORIES, getProducts } from '../services/storeService';

const SORTS = {
  featured: 'Featured',
  'price-asc': 'Price: Low to High',
  'price-desc': 'Price: High to Low',
};

export default function Shop() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [params, setParams] = useSearchParams();

  const q = params.get('q') || '';
  const category = params.get('category') || 'All';
  const sort = params.get('sort') || 'featured';

  useEffect(() => {
    getProducts().then((p) => {
      setProducts(p);
      setLoading(false);
    });
  }, []);

  const update = (key, value, defaultValue) => {
    const next = new URLSearchParams(params);
    if (!value || value === defaultValue) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    let list = products.filter((p) => {
      const matchesCat = category === 'All' || p.category === category;
      const matchesQ =
        !term ||
        p.name.toLowerCase().includes(term) ||
        p.category.toLowerCase().includes(term) ||
        (p.description || '').toLowerCase().includes(term);
      return matchesCat && matchesQ;
    });
    if (sort === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [products, q, category, sort]);

  return (
    <div className="container-k">
      <PageHeader title="Shop" subtitle={loading ? 'Loading…' : `${visible.length} product${visible.length === 1 ? '' : 's'}`} />

      {/* Controls */}
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Categories">
          {['All', ...CATEGORIES].map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={category === c}
              onClick={() => update('category', c, 'All')}
              className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                category === c ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-ink'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchBar
            id="shop-search"
            value={q}
            onChange={(v) => update('q', v, '')}
            placeholder="Search by name or category"
            className="sm:w-72"
          />
          <label className="sr-only" htmlFor="sort">Sort by</label>
          <select id="sort" value={sort} onChange={(e) => update('sort', e.target.value, 'featured')} className="input sm:w-52">
            {Object.entries(SORTS).map(([k, label]) => (
              <option key={k} value={k}>{label}</option>
            ))}
          </select>
        </div>
      </div>

      {!loading && visible.length === 0 ? (
        <EmptyState
          icon={<SearchIcon className="h-6 w-6" />}
          title="No products found"
          message={q ? `We couldn't find anything matching "${q}". Try a different search or category.` : 'There are no products in this category yet.'}
          actionLabel="Clear filters"
          onAction={() => setParams({}, { replace: true })}
        />
      ) : (
        <ProductGrid products={visible} />
      )}
    </div>
  );
}
