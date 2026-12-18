import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import ProductCard from './ProductCard';
import { GoodBeeApi } from '../../services/api';

const FILTER_TABS = [
  { id: 'all', label: 'Most Loved' },
  { id: 'Cold Processed Soaps', label: 'Cold-Cured Soaps' },
  { id: 'all-oils', label: 'Pure Oils' },
  { id: 'mists-body-lips', label: 'Body, Mists & Lips' },
  { id: 'Hair & Wellness', label: 'Hair & Wellness' },
  { id: 'powders-nutrition', label: 'Powders & Nutrition' }
];

const CURATED_BESTSELLER_IDS = [
  'gb_prod_donkey_milk_soap',
  'gb_prod_frankincense',
  'gb_prod_lavender_apricot_body_butter',
  'gb_prod_happy_feet_cream',
  'gb_prod_clear_skin_soap',
  'gb_prod_pink_lip_balm',
  'gb_prod_hair_oil',
  'gb_prod_almond_oil',
  'gb_prod_abc_powder',
  'gb_prod_rose_mist',
  'gb_prod_turmeric_soap',
  'gb_prod_geranium'
];

export default function BestsellersCarousel({ onQuickView, onExploreAll }) {
  const [allProducts, setAllProducts] = useState(() => GoodBeeApi.getInitialProductsSync());
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(false);
  const trackRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    const load = () => {
      GoodBeeApi.fetchProducts()
        .then((list) => {
          if (mounted && Array.isArray(list) && list.length > 0) {
            setAllProducts(list);
          }
          if (mounted) setLoading(false);
        })
        .catch(() => {
          if (mounted) setLoading(false);
        });
    };
    load();
    window.addEventListener('goodbee_catalog_updated', load);
    return () => {
      mounted = false;
      window.removeEventListener('goodbee_catalog_updated', load);
    };
  }, []);

  const displayedProducts = React.useMemo(() => {
    if (!allProducts.length) return [];
    if (activeTab === 'all') {
      const priority = CURATED_BESTSELLER_IDS
        .map((id) => allProducts.find((p) => p.id === id))
        .filter(Boolean);
      return priority.length >= 4 ? priority : allProducts.slice(0, 8);
    }
    if (activeTab === 'all-oils') {
      return allProducts.filter(
        (p) => p.category === 'Pure Essential Oils' || p.category === 'Cold-Pressed Oils'
      );
    }
    if (activeTab === 'mists-body-lips') {
      return allProducts.filter(
        (p) =>
          p.category === 'Botanical Mists' ||
          p.category === 'Lip & Facial Care' ||
          p.category === 'Body & Foot Care'
      );
    }
    if (activeTab === 'powders-nutrition') {
      return allProducts.filter(
        (p) =>
          p.category === 'Herbal Powders' ||
          p.category === 'Herbal Drinks & Nutrition'
      );
    }
    return allProducts.filter((p) => p.category === activeTab);
  }, [allProducts, activeTab]);

  const scrollTrack = (dir) => {
    if (!trackRef.current) return;
    const step = Math.max(280, trackRef.current.clientWidth * 0.75);
    trackRef.current.scrollBy({
      left: dir === 'left' ? -step : step,
      behavior: 'smooth'
    });
  };

  return (
    <section
      id="bestsellers"
      className="py-10 sm:py-14 bg-white border-b border-brand-gold/20 scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Centered Editorial Heading */}
        <div className="text-center max-w-2xl mx-auto space-y-1.5">
          <h2 className="font-serif text-2xl sm:text-3xl text-[#1A1918] font-bold tracking-tight">
            Popular &amp; Trending
          </h2>
          <p className="text-xs sm:text-sm text-[#635F59]">
            Breathe life into your daily care with fresh cold-cured botanicals
          </p>
        </div>

        {/* Centered Pill Filter Tabs */}
        <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {FILTER_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  if (trackRef.current) trackRef.current.scrollTo({ left: 0, behavior: 'smooth' });
                }}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex-shrink-0 ${
                  active
                    ? 'bg-[#5B0868] text-white shadow-xs'
                    : 'bg-[#FAF7F2] text-[#2D2B29] border border-brand-gold/25 hover:bg-purple-50 hover:text-[#5B0868]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Horizontal 4-Up Scrollable Product Shelf with Edge Arrows */}
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-80 rounded-2xl bg-[#FAF7F2] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="relative group/shelf">
            <button
              type="button"
              onClick={() => scrollTrack('left')}
              className="hidden sm:flex absolute -left-3 top-[40%] -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 hover:bg-white border border-brand-gold/30 shadow-md text-[#1A1918] hover:text-[#5B0868] items-center justify-center transition-all cursor-pointer"
              aria-label="Scroll bestsellers left"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => scrollTrack('right')}
              className="hidden sm:flex absolute -right-3 top-[40%] -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 hover:bg-white border border-brand-gold/30 shadow-md text-[#1A1918] hover:text-[#5B0868] items-center justify-center transition-all cursor-pointer"
              aria-label="Scroll bestsellers right"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div
              ref={trackRef}
              className="gb-scroll-fade-x flex gap-3.5 sm:gap-5 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory pb-2 overscroll-x-contain touch-pan-x"
            >
              {displayedProducts.map((product, idx) => (
                <div
                  key={product.id}
                  className="flex-shrink-0 w-[68%] sm:w-[44%] md:w-[31%] lg:w-[calc(25%-15px)] snap-start"
                >
                  <ProductCard
                    product={product}
                    idx={idx}
                    onViewDetails={onQuickView}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Centered Explore All Action */}
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => onExploreAll?.()}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-purple-50 hover:bg-[#5B0868] text-[#5B0868] hover:text-white border border-purple-200 text-xs font-semibold transition-colors cursor-pointer"
          >
            <span>View All {allProducts.length || 49} Formulations</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
