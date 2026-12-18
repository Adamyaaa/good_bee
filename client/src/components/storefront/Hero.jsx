import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ShieldCheck,
  Leaf,
  Award,
  Droplets,
  Truck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { resolveMediaUrl } from '../../utils/mediaUrl';

const HERO_SLIDES = [
  {
    id: 'slide-1',
    kicker: 'Dryness? Dullness? Harsh Synthetics?',
    headlineTop: 'Nature, Stabilized.',
    headlineAccent: 'Restore Pure Radiance.',
    benefits: [
      '6-Week Cold-Cured Glycerin',
      '100% Steam-Distilled Actives',
      'Zero Parabens, SLS or Mineral Oil'
    ],
    ctaPrimary: 'Shop Bestsellers',
    ctaPrimaryTarget: 'bestsellers',
    ctaSecondary: 'Build Routine',
    ctaSecondaryTarget: 'how-to-apply',
    image: '/assets/goodbee-poster-hero-1.jpg',
    desktopPosition: 'object-right',
    mobilePosition: 'object-[78%_15%]',
    splitRight: false
  },
  {
    id: 'slide-2',
    kicker: 'Raw Honey, Milk & Forest Botanicals',
    headlineTop: 'Pure Cold-Cured',
    headlineAccent: 'Artisanal Soap Bars.',
    benefits: [
      'Raw Donkey & Desi A2 Milk',
      'Forest Beeswax Moisture Seal',
      'Handcrafted in Small Batches'
    ],
    ctaPrimary: 'Explore Soaps',
    ctaPrimaryTarget: 'bestsellers',
    ctaSecondary: 'By Concern',
    ctaSecondaryTarget: 'shop-by-concern',
    image: '/assets/goodbee-poster-hero-2.jpg',
    desktopPosition: 'object-right',
    mobilePosition: 'object-[84%_18%]',
    splitRight: false
  },
  {
    id: 'slide-3',
    kicker: 'Steam-Distilled Florals & Cold-Pressed Oils',
    headlineTop: 'Fresh Daily Rituals.',
    headlineAccent: 'Zero Chemical Shortcuts.',
    benefits: [
      'Damask Rose & Nilgiri Rosemary',
      'Cold-Pressed Unrefined Oils',
      'Batch-Traceable Lab Purity'
    ],
    ctaPrimary: 'Browse All',
    ctaPrimaryTarget: 'formulations',
    ctaSecondary: 'Key Botanicals',
    ctaSecondaryTarget: 'ingredients',
    image: '/assets/goodbee-craft-lifestyle.jpg',
    desktopPosition: 'object-center',
    mobilePosition: 'object-[32%_25%]',
    splitRight: true
  }
];

const TRUST_PILLARS = [
  { icon: ShieldCheck, label: '6-Week Cold Cured' },
  { icon: Leaf, label: '100% Natural Actives' },
  { icon: Award, label: 'Ayush & ISO 22716' },
  { icon: Droplets, label: 'Single-Origin Apiaries' },
  { icon: Truck, label: 'Free Shipping ₹999+' }
];

export default function Hero({ onExplore, onRoutine, customSlides }) {
  const slides =
    Array.isArray(customSlides) && customSlides.length > 0 ? customSlides : HERO_SLIDES;
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [userAnnouncement, setUserAnnouncement] = useState('');
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);

  useEffect(() => {
    if (isPaused || slides.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(interval);
  }, [isPaused, slides.length]);

  const goToSlide = (nextIdx, announce = false) => {
    const normalized = ((nextIdx % slides.length) + slides.length) % slides.length;
    setCurrentSlide(normalized);
    if (announce) {
      setUserAnnouncement(`Slide ${normalized + 1} of ${slides.length}`);
    }
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    const delta = touchStartX.current - touchEndX.current;
    if (delta > 45) goToSlide(currentSlide + 1, true);
    else if (delta < -45) goToSlide(currentSlide - 1, true);
  };

  const rawSlide = slides[currentSlide % slides.length] || HERO_SLIDES[0];
  const slide = {
    ...HERO_SLIDES[currentSlide % HERO_SLIDES.length],
    ...rawSlide,
    headlineTop: rawSlide.headlineTop || rawSlide.headline || HERO_SLIDES[0].headlineTop,
    headlineAccent: rawSlide.headlineAccent || '',
    kicker: rawSlide.kicker || rawSlide.description || HERO_SLIDES[0].kicker,
    benefits: Array.isArray(rawSlide.benefits) && rawSlide.benefits.length > 0
      ? rawSlide.benefits
      : HERO_SLIDES[0].benefits
  };
  const slideImage = resolveMediaUrl(slide.image);

  const scrollToTarget = (targetId) => {
    if (targetId === 'how-to-apply' && onRoutine) {
      const el = document.getElementById('how-to-apply');
      if (el) {
        const navOffset = 104;
        const top = el.getBoundingClientRect().top + window.scrollY - navOffset;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      } else {
        onRoutine();
      }
      return;
    }
    const el = document.getElementById(targetId);
    if (el) {
      const navOffset = 104;
      const top = el.getBoundingClientRect().top + window.scrollY - navOffset;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    } else if (onExplore) {
      onExplore();
    }
  };

  return (
    <section
      id="hero"
      aria-roledescription="carousel"
      aria-label="Featured botanical collections"
      className="w-full bg-white pt-4 sm:pt-6 pb-2"
    >
      {/* Centered Rounded NatHabit-Style Editorial Banner */}
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8">
        <div
          className="group/hero relative w-full rounded-2xl sm:rounded-3xl overflow-hidden bg-[#F7F3EA] border border-black/[0.06] shadow-[0_14px_40px_-18px_rgba(14,107,92,0.16)] lg:min-h-[430px] xl:min-h-[460px] flex flex-col lg:flex-row lg:items-center"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {/* Mobile Uncropped Portrait Banner */}
          <div className="relative w-full aspect-[16/10] sm:aspect-[16/8] lg:hidden overflow-hidden bg-[#F1EAE0]">
            <AnimatePresence mode="wait">
              <motion.img
                key={`mob-${slide.id}`}
                src={slideImage}
                alt={slide.headlineTop}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                className={`w-full h-full object-cover ${slide.mobilePosition || 'object-center'}`}
              />
            </AnimatePresence>
          </div>

          {/* Desktop Background Photography (Media Preserved Unchanged) */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`desk-${slide.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
              className={`hidden lg:block absolute inset-y-0 right-0 z-0 pointer-events-none ${
                slide.splitRight ? 'w-[56%]' : 'inset-x-0'
              }`}
            >
              <img
                src={slideImage}
                alt={slide.headlineTop}
                className={`w-full h-full object-cover ${slide.desktopPosition || 'object-right'}`}
              />
              {/* Soft Atmospheric Left-Edge Blend for Crisp Copy Legibility */}
              <div
                className={`absolute inset-y-0 left-0 ${
                  slide.splitRight
                    ? 'w-32 bg-gradient-to-r from-[#F7F3EA] via-[#F7F3EA]/70 to-transparent'
                    : 'w-[58%] bg-gradient-to-r from-[#F7F3EA]/95 via-[#F7F3EA]/70 to-transparent'
                }`}
              />
            </motion.div>
          </AnimatePresence>

          {/* Left-Anchored Clean Editorial Copy & Benefit Checkmarks */}
          <div
            role="group"
            aria-roledescription="slide"
            aria-label={`${currentSlide + 1} of ${slides.length}`}
            className="relative z-10 w-full px-5 pt-6 pb-12 sm:px-8 sm:pt-8 sm:pb-12 lg:px-12 lg:py-10"
          >
            <div className="lg:w-[55%] xl:w-[52%] min-w-0 space-y-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`copy-${slide.id}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-3.5"
                >
                  <p className="text-sm sm:text-base font-medium text-[#4A5350]">
                    {slide.kicker}
                  </p>

                  <h1 className="font-serif text-[28px] sm:text-4xl lg:text-[40px] xl:text-[44px] font-bold text-[#142D29] tracking-[-0.025em] leading-[1.12]">
                    <span className="block">{slide.headlineTop}</span>
                    {slide.headlineAccent && (
                      <span className="block text-[#0E6B5C] underline decoration-[#0E6B5C]/30 decoration-2 underline-offset-[6px] mt-0.5">
                        {slide.headlineAccent}
                      </span>
                    )}
                  </h1>

                  {/* 3 Clean Checkmark Benefits (NatHabit Signature) */}
                  <ul className="space-y-1.5 pt-1">
                    {slide.benefits.map((benefit) => (
                      <li
                        key={benefit}
                        className="flex items-center gap-2 text-xs sm:text-sm font-medium text-[#273532]"
                      >
                        <CheckCircle2
                          className="w-4 h-4 text-[#0E6B5C] flex-shrink-0"
                          aria-hidden="true"
                        />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Clean Primary & Secondary CTAs */}
                  <div className="pt-2 flex flex-wrap items-center gap-2.5 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => scrollToTarget(slide.ctaPrimaryTarget || 'bestsellers')}
                      className="px-5 sm:px-6 py-2.5 sm:py-3 bg-[#0E6B5C] hover:bg-[#0A5448] text-white font-semibold text-xs sm:text-[13px] rounded-xl shadow-xs transition-all duration-150 hover:shadow-md active:scale-[0.97] inline-flex items-center gap-2 cursor-pointer"
                    >
                      <span>{slide.ctaPrimary}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => scrollToTarget(slide.ctaSecondaryTarget || 'how-to-apply')}
                      className="px-5 py-2.5 sm:py-3 bg-white/90 hover:bg-white text-[#181C1B] font-semibold text-xs sm:text-[13px] rounded-xl border border-gray-200/90 hover:border-[#0E6B5C]/40 transition-all duration-150 active:scale-[0.97] inline-flex items-center gap-2 cursor-pointer"
                    >
                      <span>{slide.ctaSecondary}</span>
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Subtle Carousel Prev / Next Controls on Desktop Hover/Focus */}
          {slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => goToSlide(currentSlide - 1, true)}
                aria-label="Previous slide"
                className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#181C1B] hover:text-[#0E6B5C] border border-gray-200/80 shadow-sm items-center justify-center opacity-0 group-hover/hero:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => goToSlide(currentSlide + 1, true)}
                aria-label="Next slide"
                className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#181C1B] hover:text-[#0E6B5C] border border-gray-200/80 shadow-sm items-center justify-center opacity-0 group-hover/hero:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              {/* Accessible Slide Marker Dots */}
              <nav
                aria-label="Hero slide selector"
                className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-white/80 backdrop-blur-xs px-2.5 py-1.5 rounded-full border border-black/5"
              >
                {slides.map((s, idx) => {
                  const isActive = idx === currentSlide % slides.length;
                  return (
                    <button
                      key={s.id || idx}
                      type="button"
                      onClick={() => goToSlide(idx, true)}
                      aria-label={`Go to slide ${idx + 1}`}
                      aria-current={isActive ? 'true' : undefined}
                      className={`h-1.5 rounded-full transition-all cursor-pointer relative before:absolute before:-inset-2 ${
                        isActive
                          ? 'w-6 bg-[#0E6B5C]'
                          : 'w-1.5 bg-[#181C1B]/25 hover:bg-[#0E6B5C]/50'
                      }`}
                    />
                  );
                })}
              </nav>
            </>
          )}

          <p className="visually-hidden" role="status" aria-live="polite">
            {userAnnouncement}
          </p>
        </div>
      </div>

      {/* Quiet Single-Row Botanical Trust Strip */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-2">
        <div className="flex flex-wrap items-center justify-center sm:justify-between gap-x-5 gap-y-2.5 py-2.5 border-b border-gray-100">
          {TRUST_PILLARS.map((pillar) => {
            const IconComp = pillar.icon;
            return (
              <div
                key={pillar.label}
                className="flex items-center gap-2 text-[#2A302E]"
              >
                <IconComp className="w-4 h-4 text-[#0E6B5C] flex-shrink-0" aria-hidden="true" />
                <span className="text-xs font-medium">{pillar.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
