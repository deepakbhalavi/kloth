import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CampaignSlider from '../components/home/CampaignSlider';
import ProductGrid from '../components/product/ProductGrid';
import { getCampaigns, getFeaturedProducts } from '../services/storeService';

const categoryTiles = [
  { name: 'Men', image: '/products/p4.jpg', blurb: 'Shirts, layers & trousers' },
  { name: 'Women', image: '/products/p5.jpg', blurb: 'Dresses, shirts & more' },
  { name: 'T-Shirts', image: '/products/p1.jpg', blurb: 'Everyday essentials' },
];

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [campaigns, setCampaigns] = useState([]);

  useEffect(() => {
    getFeaturedProducts().then(setFeatured);
    getCampaigns().then(setCampaigns);
  }, []);

  return (
    <>
      <CampaignSlider campaigns={campaigns} products={featured} />

      {/* Categories */}
      <section className="container-k mt-14 sm:mt-20">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] uppercase text-primary">Collections</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Shop by category</h2>
          </div>
          <Link to="/shop" className="text-sm font-medium text-muted transition-colors hover:text-primary">
            All categories →
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-3 lg:gap-6">
          {categoryTiles.map((c, idx) => (
            <Link
              key={c.name}
              to={`/shop?category=${encodeURIComponent(c.name)}`}
              className="group relative block h-64 overflow-hidden rounded-2xl bg-soft shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-md sm:h-72 lg:h-80"
            >
              <img
                src={c.image}
                alt={c.name}
                className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent"
              />

              {/* Top-left editorial index badge */}
              <span className="absolute top-3.5 left-3.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold tracking-wider text-ink backdrop-blur-xs">
                0{idx + 1}
              </span>

              {/* Floating clean white label card */}
              <div className="absolute inset-x-3.5 bottom-3.5 flex items-center justify-between gap-3 rounded-xl bg-white/95 px-4 py-3 shadow-sm backdrop-blur-sm transition-colors duration-200 group-hover:bg-white">
                <div className="min-w-0">
                  <h3 className="text-base font-bold tracking-tight text-ink sm:text-lg">{c.name}</h3>
                  <p className="truncate text-xs text-muted">{c.blurb}</p>
                </div>
                <span
                  aria-hidden
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-soft text-sm font-bold text-ink transition-all duration-200 group-hover:translate-x-0.5 group-hover:bg-primary group-hover:text-white"
                >
                  →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="container-k mt-16 sm:mt-24">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Featured</h2>
          <Link to="/shop" className="text-sm font-medium text-primary hover:underline">
            View all →
          </Link>
        </div>
        <ProductGrid products={featured} showDiscountBlock />
      </section>
    </>
  );
}
