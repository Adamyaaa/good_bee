import React, { useState, useEffect, useMemo } from 'react';
import ProductCard from './ProductCard';
import { Search, Layers, ArrowRight, RotateCcw } from 'lucide-react';
import { GoodBeeApi } from '../../services/api';
import { PRODUCT_CATEGORIES } from '../../data/productsData';

const CATEGORIES = PRODUCT_CATEGORIES;
const CONCERNS = [
  'All',
  'Hair Fall & Scalp',
  'Barrier Repair',
  'Acne & Blemishes',
  'Pigmentation & Tone',
  'Dryness & Moisture Deficit',
  'Youth & Radiance'
];

export default function InteractiveSpaCatalog({
  activeConcern = 'All',
  onQuickView,
  externalSearchQuery = '',
  onExploreRoutines
}) {
  const [products, setProducts] = useState(() => GoodBeeApi.getInitialProductsSync());
  const [loading, setLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedConcern, setSelectedConcern] = useState(activeConcern);
  const [searchQuery, setSearchQuery] = useState(externalSearchQuery);
  const [sortBy, setSortBy] = useState('featured');

  useEffect(() => {
    if (externalSearchQuery !== undefined) {
      setSearchQuery(externalSearchQuery);
      if (externalSearchQuery) {
        setSelectedCategory('All');
        setSelectedConcern('All');
      }
    }
  }, [externalSearchQuery]);

  useEffect(() => {
    if (!activeConcern || activeConcern === 'All') {
      setSelectedCategory('All');
      setSelectedConcern('All');
      return;
    }

    const matchedCat = CATEGORIES.find((cat) => cat.toLowerCase() === activeConcern.toLowerCase());
    if (matchedCat) {
      setSelectedCategory(matchedCat);
      setSelectedConcern('All');
      return;
    }

    const matchedConcern = CONCERNS.find(
      (c) =>
        c.toLowerCase() === activeConcern.toLowerCase() ||
        c.toLowerCase().includes(activeConcern.toLowerCase()) ||
        activeConcern.toLowerCase().includes(c.toLowerCase())
    );
    if (matchedConcern) {
      setSelectedConcern(matchedConcern);
      setSelectedCategory('All');
      return;
    }

    setSelectedConcern(activeConcern);
  }, [activeConcern]);

  useEffect(() => {
    const params = {};
    if (selectedCategory !== 'All') params.category = selectedCategory;
    if (selectedConcern !== 'All') params.concern = selectedConcern;
    if (searchQuery.trim()) params.search = searchQuery.trim();
    setProducts(GoodBeeApi.getInitialProductsSync(params));

    fetchProducts(true);
    const handleCatalogUpdate = () => fetchProducts(true);
    window.addEventListener('goodbee_catalog_updated', handleCatalogUpdate);
    return () => window.removeEventListener('goodbee_catalog_updated', handleCatalogUpdate);
  }, [selectedCategory, selectedConcern, searchQuery]);

  const fetchProducts = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const params = {};
      if (selectedCategory !== 'All') params.category = selectedCategory;
      if (selectedConcern !== 'All') params.concern = selectedConcern;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const list = await GoodBeeApi.fetchProducts(params);
      setProducts(list || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const sortedProducts = useMemo(() => {
    const copy = [...products];
    if (sortBy === 'price-low') copy.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-high') copy.sort((a, b) => b.price - a.price);
    return copy;
  }, [products, sortBy]);

  const hasFilters = selectedCategory !== 'All' || selectedConcern !== 'All' || searchQuery.trim() !== '';

  const resetAll = () => {
    setSelectedCategory('All');
    setSelectedConcern('All');
    setSearchQuery('');
    setSortBy('featured');
  };

  return (
    <section id="formulations" className="py-12 sm:py-16 bg-[#FAF7F2] border-b border-brand-gold/20 scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        {/* Centered Header + Routine Combo Pill */}
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <h2 className="font-serif text-2xl sm:text-3xl text-[#1A1918] font-bold tracking-tight">
            All Botanical Formulations
          </h2>
          <p className="text-xs sm:text-sm text-[#635F59]">
            Explore 100% pure cold-cured soaps, essential oils, hydrosols &amp; herbal wellness
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => onExploreRoutines?.()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-50 hover:bg-[#5B0868] text-[#5B0868] hover:text-white border border-purple-200 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Routine Combos • Save 20%</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Clean Unified Filter Toolbar */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-brand-gold/25 shadow-xs space-y-3.5">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-1 lg:pb-0 lg:flex-wrap">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer flex-shrink-0 ${
                    selectedCategory === cat
                      ? 'bg-[#5B0868] text-white shadow-2xs'
                      : 'bg-[#FAF7F2] text-[#2D2B29] border border-brand-gold/20 hover:bg-purple-50 hover:text-[#5B0868]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <div className="relative flex-1 lg:w-60">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  aria-label="Filter formulations by keyword"
                  placeholder="Search actives or SKUs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 bg-[#FAF7F2] border border-brand-gold/30 rounded-xl text-[16px] sm:text-xs text-[#1A1918] focus:outline-none focus:border-[#5B0868] focus:bg-white"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort formulations"
                className="px-3 py-2 bg-[#FAF7F2] border border-brand-gold/30 rounded-xl text-xs font-medium text-[#1A1918] focus:outline-none focus:border-[#5B0868] cursor-pointer"
              >
                <option value="featured">Featured</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-brand-gold/15 flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar lg:flex-wrap">
            <span className="text-[11px] font-semibold text-[#635F59] mr-1 flex-shrink-0">
              Concern:
            </span>
            {CONCERNS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSelectedConcern(c)}
                className={`px-3 py-1 rounded-full text-[11px] whitespace-nowrap transition-all cursor-pointer flex-shrink-0 ${
                  selectedConcern === c
                    ? 'bg-[#1A1918] text-white font-semibold'
                    : 'bg-[#FAF7F2] text-[#2D2B29] border border-brand-gold/20 hover:bg-purple-50 hover:text-[#5B0868]'
                }`}
              >
                {c}
              </button>
            ))}

            {hasFilters && (
              <button
                type="button"
                onClick={resetAll}
                className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 hover:text-rose-800 cursor-pointer flex-shrink-0 pl-2"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Catalog Grid */}
        <div>
          <div className="flex justify-between items-center text-xs text-[#635F59] mb-4">
            <span>
              Showing <strong className="text-[#1A1918]">{sortedProducts.length}</strong> formulations
              {searchQuery.trim() ? ` matching "${searchQuery.trim()}"` : ''}
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-80 rounded-2xl bg-white/80 animate-pulse" />
              ))}
            </div>
          ) : sortedProducts.length === 0 ? (
            <div className="text-center py-14 bg-white rounded-2xl border border-brand-gold/25 p-8 space-y-3">
              <p className="font-serif text-lg text-[#1A1918]">
                No formulations found for this filter combination
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="px-5 py-2.5 bg-[#5B0868] hover:bg-[#480653] text-white text-xs font-semibold rounded-full transition-colors cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
              {sortedProducts.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  idx={idx}
                  onViewDetails={onQuickView}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
