import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, Search } from 'lucide-react';
import api from '../services/api';
import ProductCard from '../components/ProductCard';

const CATEGORIES = ['All', 'Women', 'Men', 'Ethnic & Festive', 'Outerwear', 'Accessories'];
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'One Size'];
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Highest Rated' },
];

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [pagination, setPagination] = useState({ page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const category = searchParams.get('category') || 'All';
  const search = searchParams.get('search') || '';
  const size = searchParams.get('size') || '';
  const sort = searchParams.get('sort') || 'newest';
  const newArrival = searchParams.get('newArrival') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const inStock = searchParams.get('inStock') || '';
  const page = Number(searchParams.get('page')) || 1;

  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  const loadProducts = useCallback(() => {
    setLoading(true);
    const params = {};
    if (category && category !== 'All') params.category = category;
    if (search) params.search = search;
    if (size) params.size = size;
    if (sort) params.sort = sort;
    if (newArrival) params.newArrival = newArrival;
    if (maxPrice) params.maxPrice = maxPrice;
    if (inStock) params.inStock = inStock;
    if (page > 1) params.page = page;

    api
      .get('/products', { params })
      .then((res) => {
        setProducts(res.data.products || []);
        setTotal(res.data.pagination?.total || 0);
        setPagination(res.data.pagination || { page: 1, pages: 1 });
      })
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [category, search, size, sort, newArrival, maxPrice, inStock, page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    const onSync = () => loadProducts();
    window.addEventListener('zavio-catalog-updated', onSync);
    window.addEventListener('storage', onSync);
    let bc;
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel('zavio_catalog_channel');
      bc.onmessage = onSync;
    }
    return () => {
      window.removeEventListener('zavio-catalog-updated', onSync);
      window.removeEventListener('storage', onSync);
      bc?.close();
    };
  }, [loadProducts]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'All') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchParams({});
    setSearchInput('');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParam('search', searchInput.trim());
  };

  const FilterPanel = () => (
    <div className="space-y-8">
      {/* Category */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.2em] font-semibold text-[#141414] mb-3">
          Department
        </h3>
        <div className="space-y-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                updateParam('category', cat);
                setMobileFilterOpen(false);
              }}
              className={`block w-full text-left py-1.5 text-sm transition-colors ${
                category === cat
                  ? 'font-semibold text-[#141414] underline underline-offset-4 decoration-[#B8925A]'
                  : 'text-[#141414]/65 hover:text-[#141414]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Size */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.2em] font-semibold text-[#141414] mb-3">
          Size
        </h3>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((s) => (
            <button
              key={s}
              onClick={() => updateParam('size', size === s ? '' : s)}
              className={`px-3 py-1.5 text-xs border transition-colors ${
                size === s
                  ? 'bg-[#141414] text-[#FAF8F5] border-[#141414]'
                  : 'border-[#141414]/20 text-[#141414]/80 hover:border-[#141414]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Price Ceiling */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.2em] font-semibold text-[#141414] mb-3">
          Price Range
        </h3>
        <div className="space-y-1.5 text-sm">
          {[
            { label: 'All Prices', val: '' },
            { label: 'Under ₹5,000', val: '5000' },
            { label: 'Under ₹8,500', val: '8500' },
            { label: 'Under ₹12,000', val: '12000' },
          ].map((p) => (
            <button
              key={p.label}
              onClick={() => updateParam('maxPrice', p.val)}
              className={`block w-full text-left py-1 transition-colors ${
                maxPrice === p.val
                  ? 'font-semibold text-[#141414]'
                  : 'text-[#141414]/65 hover:text-[#141414]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div>
        <label className="flex items-center gap-2.5 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={inStock === 'true'}
            onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : '')}
            className="accent-[#141414] w-4 h-4"
          />
          <span className="text-xs uppercase tracking-[0.16em] font-semibold">In Stock Only</span>
        </label>
      </div>

      <button
        onClick={clearFilters}
        className="w-full py-2.5 border border-[#141414]/30 text-xs uppercase tracking-[0.16em] hover:bg-[#141414] hover:text-white transition-colors"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      {/* Page Header */}
      <div className="border-b border-[#141414]/10 pb-8 mb-8">
        <p className="text-xs uppercase tracking-[0.25em] text-[#B8925A] font-semibold">
          Zavio Collection
        </p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mt-2">
          <div>
            <h1 className="font-editorial text-4xl sm:text-5xl text-[#141414]">
              {category === 'All' ? 'All Garments' : category}
            </h1>
            <p className="text-sm text-[#141414]/60 mt-1">
              {loading ? 'Curating garments...' : `Showing ${total} curated pieces`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-0 sm:w-64">
              <Search className="w-4 h-4 text-[#141414]/45 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Filter by fabric, cut..."
                className="w-full min-w-0 bg-white border border-[#141414]/20 pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#141414]"
              />
            </form>

            <button
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2 border border-[#141414]/25 bg-white text-xs uppercase tracking-[0.16em]"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>

            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="bg-white border border-[#141414]/20 px-3 py-2 text-xs uppercase tracking-wider focus:outline-none focus:border-[#141414]"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active filter chips */}
        {(search || size || maxPrice || newArrival) && (
          <div className="flex flex-wrap items-center gap-2 mt-4">
            {search && (
              <button
                onClick={() => updateParam('search', '')}
                className="inline-flex items-center gap-1.5 bg-[#EDE8E0] px-3 py-1 text-xs"
              >
                <span>Search: {search}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {size && (
              <button
                onClick={() => updateParam('size', '')}
                className="inline-flex items-center gap-1.5 bg-[#EDE8E0] px-3 py-1 text-xs"
              >
                <span>Size: {size}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {maxPrice && (
              <button
                onClick={() => updateParam('maxPrice', '')}
                className="inline-flex items-center gap-1.5 bg-[#EDE8E0] px-3 py-1 text-xs"
              >
                <span>Under ₹{Number(maxPrice).toLocaleString('en-IN')}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {newArrival && (
              <button
                onClick={() => updateParam('newArrival', '')}
                className="inline-flex items-center gap-1.5 bg-[#EDE8E0] px-3 py-1 text-xs"
              >
                <span>New Arrivals</span>
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-28">
            <FilterPanel />
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 sm:gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="animate-pulse space-y-3">
                  <div className="aspect-[5/4] sm:aspect-[4/5] bg-[#141414]/10" />
                  <div className="h-4 bg-[#141414]/10 w-2/3" />
                  <div className="h-4 bg-[#141414]/10 w-1/3" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="py-20 text-center space-y-4 bg-[#EDE8E0]/40 p-8">
              <p className="font-editorial text-3xl text-[#141414]">No garments match your selection</p>
              <p className="text-sm text-[#141414]/65">
                Try clearing one of your filters or exploring all Zavio Fashion collections.
              </p>
              <button
                onClick={clearFilters}
                className="px-6 py-3 bg-[#141414] text-[#FAF8F5] text-xs uppercase tracking-[0.18em]"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 sm:gap-6">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}

          {pagination.pages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => updateParam('page', String(pagination.page - 1))}
                className="px-4 py-2 border border-[#141414]/25 text-xs uppercase tracking-wider disabled:opacity-40 hover:border-[#141414]"
              >
                Previous
              </button>
              <span className="text-xs tracking-wider text-[#141414]/70">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.pages}
                onClick={() => updateParam('page', String(pagination.page + 1))}
                className="px-4 py-2 border border-[#141414]/25 text-xs uppercase tracking-wider disabled:opacity-40 hover:border-[#141414]"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-[#FAF8F5] h-full p-6 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#141414]/10">
              <h2 className="font-editorial text-2xl">Filter Garments</h2>
              <button onClick={() => setMobileFilterOpen(false)} aria-label="Close filters">
                <X className="w-5 h-5" />
              </button>
            </div>
            <FilterPanel />
          </div>
        </div>
      )}
    </div>
  );
}
