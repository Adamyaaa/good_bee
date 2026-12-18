import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Leaf, Search, FlaskConical, Sun, CheckCircle2, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { resolveMediaUrl } from '../../utils/mediaUrl';

const STORY_STEPS = [
  {
    step: '01',
    shortLabel: 'Mindful Sourcing',
    title: 'Single-Origin Botanicals',
    icon: Leaf,
    image: '/product_media/brahmi-neem-hair-oil.jpg',
    description:
      'Wild forest beeswax, cold-pressed oils, and herbs harvested at peak maturity.'
  },
  {
    step: '02',
    shortLabel: 'Active Isolation',
    title: 'Low-Temperature Extraction',
    icon: Search,
    image: '/product_media/frankincense-essential-oil.jpg',
    description:
      'Steam hydro-distillation preserves active terpenes with zero synthetic solvents.'
  },
  {
    step: '03',
    shortLabel: 'Cold-Cure Aging',
    title: '6-Week Cold-Processed Bars',
    icon: FlaskConical,
    image: '/product_media/clear-skin-soap-1.jpg',
    description:
      'Retains 100% natural glycerin—never stripped by sulfates or artificial foamers.'
  },
  {
    step: '04',
    shortLabel: 'Skin Ritual',
    title: 'Daily Barrier Radiance',
    icon: Sun,
    image: '/assets/goodbee-craft-lifestyle.jpg',
    description:
      'Weightless absorption that restores barrier bounce AM and PM.'
  }
];

export default function ScrollyBrandStory() {
  const [activeStep, setActiveStep] = useState(0);
  const [isAutoPlay, setIsAutoPlay] = useState(true);

  useEffect(() => {
    if (!isAutoPlay) return;
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % STORY_STEPS.length);
    }, 6500);
    return () => clearInterval(interval);
  }, [isAutoPlay]);

  const step = STORY_STEPS[activeStep];
  const Icon = step.icon;

  const handleNext = () => {
    setIsAutoPlay(false);
    setActiveStep((prev) => (prev + 1) % STORY_STEPS.length);
  };

  const handlePrev = () => {
    setIsAutoPlay(false);
    setActiveStep((prev) => (prev - 1 + STORY_STEPS.length) % STORY_STEPS.length);
  };

  return (
    <section id="scrolly-story" className="py-12 sm:py-16 bg-[#FAF7F2] border-b border-brand-gold/20 relative overflow-hidden scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        {/* Centered Header + Controls */}
        <div className="relative text-center max-w-2xl mx-auto space-y-1.5">
          <h2 className="font-serif text-2xl sm:text-3xl text-[#1A1918] font-bold tracking-tight">
            Our Botanical Craft
          </h2>
          <p className="text-xs sm:text-sm text-[#635F59]">
            From wild forest apiaries and steam distillation to 6-week cold-cured care
          </p>
        </div>

        {/* 4 Interactive Stage Pills + Cycle Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 flex-1">
            {STORY_STEPS.map((s, idx) => {
              const StepIcon = s.icon;
              const isActive = activeStep === idx;
              return (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => {
                    setIsAutoPlay(false);
                    setActiveStep(idx);
                  }}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    isActive
                      ? 'bg-[#5B0868] text-white border-[#5B0868] shadow-xs'
                      : 'bg-white border-brand-gold/25 text-[#1A1918] hover:border-[#5B0868]/35 hover:bg-purple-50/40'
                  }`}
                >
                  <StepIcon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-amber-300' : 'text-[#5B0868]'}`} />
                  <span className="font-serif text-xs sm:text-sm font-semibold truncate">{s.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => setIsAutoPlay(!isAutoPlay)}
              className="p-2 rounded-full border border-brand-gold/30 bg-white text-[#5B0868] hover:bg-purple-50 transition-colors cursor-pointer"
              aria-label={isAutoPlay ? 'Pause auto-cycle' : 'Play auto-cycle'}
            >
              {isAutoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handlePrev}
              className="p-2 rounded-full border border-brand-gold/30 bg-white text-gray-800 hover:bg-purple-50 hover:text-[#5B0868] transition-colors cursor-pointer"
              aria-label="Previous Stage"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="p-2 rounded-full border border-brand-gold/30 bg-white text-gray-800 hover:bg-purple-50 hover:text-[#5B0868] transition-colors cursor-pointer"
              aria-label="Next Stage"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Clean Stage Card */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center bg-white rounded-3xl p-5 sm:p-8 border border-brand-gold/25 shadow-xs">
          <div className="md:col-span-7 space-y-3">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28 }}
                className="space-y-2.5"
              >
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#5B0868]">
                  <Icon className="w-4 h-4" />
                  <span>Step {step.step} / 04</span>
                </div>
                <h3 className="font-serif text-xl sm:text-2xl lg:text-3xl text-[#1A1918] font-bold">
                  {step.title}
                </h3>
                <p className="text-sm text-[#635F59] leading-relaxed max-w-xl">
                  {step.description}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="md:col-span-5 flex justify-center">
            <div className="w-full max-w-[260px] bg-[#FAF7F2] rounded-2xl p-2 border border-brand-gold/25">
              <div className="aspect-square rounded-xl overflow-hidden bg-white">
                <img
                  src={resolveMediaUrl(step.image)}
                  alt={step.title}
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
