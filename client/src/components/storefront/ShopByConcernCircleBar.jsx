import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CONCERNS_DATA } from '../../data/concernsData';
import { resolveMediaUrl } from '../../utils/mediaUrl';

const SHORT_LABELS = {
  'flash-deals': 'Flash Deals',
  'hair-care': 'Hair Care',
  'face-care': 'Face Care',
  'lip-care': 'Lip Care',
  'body-soaps': 'Body & Soaps',
  'winter-care': 'Winter Care',
  'pure-oils': 'Pure Oils',
  'baby-care': 'Baby Care',
  'herbal-powders': 'Herbal Powders',
  'herbal-nutrition': 'Nutrition'
};

export default function ShopByConcernCircleBar({
  selectedConcernId,
  onSelectConcern,
  variant = 'compact',
  className = ''
}) {
  const scrollContainerRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [hasOverflow, setHasOverflow] = useState(false);

  const updateScrollMetrics = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    const maxScroll = Math.max(0, scrollWidth - clientWidth);
    setHasOverflow(maxScroll > 8);
    setCanScrollLeft(scrollLeft > 8);
    setCanScrollRight(scrollLeft < maxScroll - 8);
    setScrollProgress(maxScroll > 0 ? Math.min(1, Math.max(0, scrollLeft / maxScroll)) : 0);
  }, []);

  useEffect(() => {
    updateScrollMetrics();
    window.addEventListener('resize', updateScrollMetrics);
    return () => window.removeEventListener('resize', updateScrollMetrics);
  }, [updateScrollMetrics]);

  const handleScroll = (direction) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const step = direction === 'left' ? -260 : 260;
    el.scrollBy({ left: step, behavior: 'smooth' });
  };

  return (
    <div className={`relative w-full bg-[#FAF7F2] ${className}`}>
      {variant === 'section' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-5 text-center">
          <h2 className="font-serif text-2xl sm:text-3xl text-[#1A1918] font-semibold tracking-tight">
            Shop by Concern &amp; Botanical Need
          </h2>
          <p className="text-xs sm:text-sm text-[#635F59] mt-1">
            Fresh small-batch rituals tailored for everyday skin, hair &amp; wellness goals
          </p>
        </div>
      )}

      <div className="relative max-w-7xl mx-auto px-2 sm:px-6">
        {/* Subtle Desktop Scroll Buttons when Overflowing */}
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => handleScroll('left')}
            className="hidden sm:flex absolute left-2 top-[38%] -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/95 border border-purple-200 shadow-sm text-gray-700 hover:text-[#5B0868] hover:bg-purple-50 items-center justify-center transition-all cursor-pointer"
            aria-label="Scroll categories left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        {canScrollRight && (
          <button
            type="button"
            onClick={() => handleScroll('right')}
            className="hidden sm:flex absolute right-2 top-[38%] -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/95 border border-purple-200 shadow-sm text-gray-700 hover:text-[#5B0868] hover:bg-purple-50 items-center justify-center transition-all cursor-pointer"
            aria-label="Scroll categories right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}

        {/* Airy Circular Story Track */}
        <div
          ref={scrollContainerRef}
          onScroll={updateScrollMetrics}
          className="gb-scroll-fade-x flex items-start justify-start xl:justify-center gap-3 sm:gap-5 lg:gap-6 overflow-x-auto no-scrollbar py-1.5 px-2 scroll-smooth touch-pan-x overscroll-x-contain"
        >
          {CONCERNS_DATA.map((item) => {
            const isSelected = selectedConcernId === item.id;
            const displayLabel = SHORT_LABELS[item.id] || item.label;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectConcern && onSelectConcern(item)}
                className="group flex flex-col items-center flex-shrink-0 w-[76px] sm:w-[86px] cursor-pointer transition-transform duration-200 active:scale-95 sm:hover:-translate-y-0.5"
              >
                <div className="relative">
                  <div
                    className={`w-[64px] h-[64px] sm:w-[74px] sm:h-[74px] rounded-full p-[2.5px] bg-white transition-all duration-200 flex items-center justify-center ${
                      isSelected
                        ? 'border-2 border-[#5B0868] ring-2 ring-purple-100 shadow-sm'
                        : item.isPromo
                        ? 'border-[1.5px] border-[#B59363] group-hover:border-[#5B0868]'
                        : 'border-[1.5px] border-brand-gold/50 group-hover:border-[#5B0868]'
                    }`}
                  >
                    <div className="w-full h-full rounded-full overflow-hidden bg-brand-cream">
                      <img
                        src={resolveMediaUrl(item.image)}
                        alt={item.label}
                        className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  </div>
                </div>

                <span
                  className={`mt-1.5 text-center text-[11px] sm:text-[12px] leading-tight transition-colors ${
                    isSelected
                      ? 'text-[#5B0868] font-semibold'
                      : 'text-[#1A1918] font-medium group-hover:text-[#5B0868]'
                  }`}
                >
                  {displayLabel}
                  {item.isPromo ? ' 🔥' : ''}
                </span>
              </button>
            );
          })}
        </div>

        {/* Centered Scroll Indicator Bar */}
        <div className="flex justify-center pt-1 pb-0.5" aria-hidden="true">
          <div className="w-36 sm:w-44 h-[3px] rounded-full bg-brand-sand overflow-hidden relative">
            <div
              className="h-full rounded-full bg-[#5B0868]/75 transition-transform duration-150"
              style={{
                width: hasOverflow ? '42%' : '100%',
                transform: hasOverflow ? `translateX(${scrollProgress * 138}%)` : 'translateX(0%)'
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
