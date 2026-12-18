import React, { useEffect, useState } from 'react';
import { resolveMediaUrl } from '../../utils/mediaUrl';

export default function SplashScreen({ durationMs = 750, onFinish }) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), Math.max(450, durationMs - 150));
    const finishTimer = setTimeout(() => {
      onFinish?.();
    }, durationMs);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(finishTimer);
    };
  }, [durationMs, onFinish]);

  return (
    <div
      className={`fixed inset-0 z-[100] bg-[#FAF7F2] flex flex-col items-center justify-center transition-opacity duration-200 select-none ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-label="Good Bee Loading"
    >
      <div className="flex flex-col items-center space-y-4 px-6 text-center animate-in fade-in zoom-in-95 duration-200">
        <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-white border border-brand-gold/40 shadow-luxury flex items-center justify-center p-4">
          <img
            src={resolveMediaUrl('/assets/goodbee-logo-transparent.png')}
            alt="Good Bee"
            className="w-full h-full object-contain"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = resolveMediaUrl('/assets/goodbee-bee-mark-gold.png');
            }}
          />
        </div>

        <div className="space-y-1">
          <h1 className="font-serif text-3xl sm:text-4xl tracking-[0.18em] font-semibold text-[#1A1918]">
            GOOD BEE
          </h1>
          <p className="text-[11px] uppercase tracking-[0.26em] text-[#5B0868] font-bold">
            100% Natural Skincare
          </p>
        </div>
      </div>
    </div>
  );
}
