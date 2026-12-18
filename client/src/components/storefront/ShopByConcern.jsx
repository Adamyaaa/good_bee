import React from 'react';
import { ArrowRight } from 'lucide-react';
import { CONCERNS_DATA } from '../../data/concernsData';
import { resolveMediaUrl } from '../../utils/mediaUrl';

const STARTING_PRICES = {
  'flash-deals': 249,
  'hair-care': 225,
  'face-care': 275,
  'lip-care': 299,
  'body-soaps': 220,
  'winter-care': 299,
  'pure-oils': 375,
  'baby-care': 340,
  'herbal-powders': 225,
  'herbal-nutrition': 329
};

export default function ShopByConcern({ onSelectConcern }) {
  const handleSelect = (concernItem) => {
    if (onSelectConcern) {
      onSelectConcern(concernItem);
    }
  };

  return (
    <section className="py-12 sm:py-16 bg-[#F6F8F7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Centered NatHabit-Style Heading */}
        <div className="text-center max-w-2xl mx-auto space-y-1.5">
          <h2 className="font-serif text-2xl sm:text-3xl text-[#181C1B] font-bold tracking-tight">
            Shop by Concern
          </h2>
          <p className="text-xs sm:text-sm text-[#555E5B]">
            Targeted pure-botanical collections crafted for your skin, scalp &amp; wellness goals
          </p>
        </div>

        {/* Clean 5-Column Editorial Concern Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-5">
          {CONCERNS_DATA.map((concern) => {
            const startingAt = STARTING_PRICES[concern.id] || 275;
            return (
              <button
                key={concern.id}
                type="button"
                onClick={() => handleSelect(concern)}
                className="group text-left bg-white rounded-2xl border border-gray-200/70 p-2.5 sm:p-3 hover:border-[#0E6B5C]/35 hover:shadow-[0_12px_28px_-14px_rgba(14,107,92,0.18)] transition-all duration-200 cursor-pointer flex flex-col justify-between"
              >
                <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#F6F8F7] mb-3">
                  <img
                    src={resolveMediaUrl(concern.image)}
                    alt={concern.label}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                </div>

                <div className="px-1 pb-1 space-y-1">
                  <h3 className="font-serif text-sm sm:text-[15px] font-semibold text-[#181C1B] group-hover:text-[#0E6B5C] transition-colors leading-snug truncate">
                    {concern.label}
                  </h3>
                  <div className="flex items-center justify-between text-[11px] sm:text-xs text-[#555E5B]">
                    <span>Starting ₹{startingAt}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#0E6B5C] group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
