import React from 'react';
import { ArrowRight } from 'lucide-react';
import { resolveMediaUrl } from '../../utils/mediaUrl';

const HERO_BOTANICALS = [
  {
    name: 'Forest Beeswax & Lavender',
    role: '48H breathable moisture seal',
    searchKeyword: 'Lavender',
    image: '/product_media/lavender-apricot-body-butter-1.jpg'
  },
  {
    name: 'Donkey & Desi A2 Milk',
    role: 'Gentle ceramide barrier care',
    searchKeyword: 'Milk',
    image: '/product_media/donkey-milk-soap.jpg'
  },
  {
    name: 'Wild Frankincense Resin',
    role: 'Firmness & skin calm',
    searchKeyword: 'Frankincense',
    image: '/product_media/frankincense-essential-oil.jpg'
  },
  {
    name: 'Nilgiri Rosemary & Brahmi',
    role: 'Scalp & follicle vitality',
    searchKeyword: 'Rosemary',
    image: '/product_media/brahmi-neem-hair-oil.jpg'
  }
];

export default function ParallaxIngredientStory({ onSelectIngredient }) {
  return (
    <section
      id="ingredients"
      className="py-12 sm:py-16 bg-white border-b border-brand-gold/20 relative scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Centered Header */}
        <div className="text-center max-w-2xl mx-auto space-y-1.5">
          <h2 className="font-serif text-2xl sm:text-3xl text-[#1A1918] font-bold tracking-tight">
            Shop by Hero Botanical
          </h2>
          <p className="text-xs sm:text-sm text-[#635F59]">
            Single-origin beeswax, raw milks, cold-pressed oils &amp; slow-infused herbs
          </p>
        </div>

        {/* Clean 4-Column Interactive Ingredient Tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {HERO_BOTANICALS.map((active) => (
            <button
              key={active.name}
              type="button"
              onClick={() => onSelectIngredient?.(active.searchKeyword)}
              className="group text-left bg-[#FAF7F2] rounded-2xl border border-brand-gold/25 hover:border-[#5B0868]/35 hover:bg-white p-3 sm:p-4 space-y-3 hover:shadow-xl transition-all duration-200 flex flex-col justify-between cursor-pointer"
            >
              <div className="space-y-3 w-full">
                <div className="aspect-square rounded-xl overflow-hidden bg-white border border-brand-gold/15">
                  <img
                    src={resolveMediaUrl(active.image)}
                    alt={active.name}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                </div>

                <div>
                  <h3 className="font-serif text-sm sm:text-base font-semibold text-[#1A1918] group-hover:text-[#5B0868] transition-colors">
                    {active.name}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-[#635F59] mt-0.5">
                    {active.role}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-brand-gold/20 w-full flex items-center justify-between text-xs font-semibold text-[#5B0868]">
                <span>Explore Actives</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
