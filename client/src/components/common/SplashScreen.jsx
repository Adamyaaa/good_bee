import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export default function SplashScreen({ durationMs = 1900, onFinish }) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), Math.max(1200, durationMs - 240));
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
      className={`fixed inset-0 z-[100] bg-[#FAF7F2] flex flex-col items-center justify-center transition-opacity duration-250 select-none overflow-hidden ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-label="GoodBee Loading"
    >
      {/* Subtle warm radial glow behind emblem */}
      <div
        className="absolute w-72 h-72 rounded-full pointer-events-none opacity-60"
        style={{
          background: 'radial-gradient(circle, rgba(201,169,110,0.22) 0%, rgba(91,8,104,0.04) 55%, transparent 75%)'
        }}
      />

      <div
        className="relative flex flex-col items-center space-y-5 px-6 text-center"
        style={{ perspective: '900px' }}
      >
        {/* 3D Medallion Stage */}
        <div className="relative w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center" style={{ transformStyle: 'preserve-3d' }}>
          {/* Landing ripple ring */}
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: [0.85, 1.18, 1.28], opacity: [0, 0.55, 0] }}
            transition={{ duration: 0.8, delay: 1.08, ease: 'easeOut' }}
            className="absolute inset-0 rounded-full border-2 border-[#C9A96E]/60 pointer-events-none"
          />

          {/* Medallion Disc */}
          <motion.div
            initial={{ scale: 0.82, rotateX: 22, opacity: 0 }}
            animate={{ scale: 1, rotateX: 0, opacity: 1 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full h-full rounded-full bg-white border border-[#C9A96E]/50 shadow-[0_18px_45px_rgba(26,25,24,0.09),0_4px_14px_rgba(201,169,110,0.22)] flex items-center justify-center overflow-visible"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Inner subtle gold ring */}
            <div className="absolute inset-2 rounded-full border border-[#C9A96E]/20 pointer-events-none" />

            {/* Dashed Loop-de-Loop Flight Trail (matches GoodBee logo mark) */}
            <svg
              viewBox="0 0 140 140"
              className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
              fill="none"
            >
              <motion.path
                d="M 18 112 C 36 106, 52 96, 56 80 C 60 64, 42 54, 34 66 C 26 78, 42 94, 64 84 C 72 80, 77 75, 82 70"
                stroke="#C9A96E"
                strokeWidth="3.6"
                strokeLinecap="round"
                strokeDasharray="6 7"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: [0, 1], opacity: [0, 0.95] }}
                transition={{ duration: 1.05, delay: 0.12, ease: [0.25, 0.8, 0.25, 1] }}
              />
            </svg>

            {/* 3D Flying Bee that swoops in and settles into logo pose */}
            <motion.div
              className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center"
              style={{ transformStyle: 'preserve-3d' }}
              initial={{
                x: -90,
                y: 68,
                scale: 0.42,
                rotateX: 38,
                rotateY: -44,
                rotateZ: 28,
                opacity: 0
              }}
              animate={{
                x: [-90, -34, -52, -16, 10],
                y: [68, 18, -8, 10, -10],
                scale: [0.42, 1.15, 1.24, 1.08, 1],
                rotateX: [38, -16, 14, -8, 0],
                rotateY: [-44, 28, -22, 12, 0],
                rotateZ: [28, -18, 16, -6, 0],
                opacity: [0, 1, 1, 1, 1]
              }}
              transition={{
                duration: 1.15,
                times: [0, 0.3, 0.58, 0.82, 1],
                ease: [0.22, 1, 0.36, 1]
              }}
            >
              {/* Soft 3D flight shadow underneath bee that tightens on landing */}
              <motion.div
                className="absolute w-10 h-4 rounded-full bg-[#1A1918]/15 blur-[5px]"
                style={{ bottom: '18%', left: '34%' }}
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{
                  scale: [0.5, 1.3, 1.1, 0.85, 0.72],
                  opacity: [0, 0.25, 0.2, 0.14, 0.08],
                  y: [18, 14, 10, 4, 0]
                }}
                transition={{ duration: 1.15, times: [0, 0.3, 0.58, 0.82, 1] }}
              />

              {/* GoodBee Logo-Matched Vector Bee */}
              <svg
                viewBox="0 0 120 120"
                className="w-full h-full drop-shadow-[0_4px_8px_rgba(201,169,110,0.3)] overflow-visible"
                fill="none"
              >
                <defs>
                  <linearGradient id="goodbeeGold" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#DEC28E" />
                    <stop offset="55%" stopColor="#C9A96E" />
                    <stop offset="100%" stopColor="#9F8055" />
                  </linearGradient>
                  <linearGradient id="wingShimmer" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FFFDF8" stopOpacity="0.92" />
                    <stop offset="100%" stopColor="#EFE3CA" stopOpacity="0.65" />
                  </linearGradient>
                </defs>

                {/* Bee group tilted at ~42deg up-right matching the GoodBee mark */}
                <g transform="translate(60, 58) rotate(-42)">
                  {/* Upper Wing (flutters in 3D during flight, settles on landing) */}
                  <motion.g
                    style={{ originX: '4px', originY: '0px' }}
                    animate={{
                      rotate: [0, -24, 14, -22, 12, -16, 8, 0],
                      scaleY: [1, 0.55, 1.05, 0.5, 1.05, 0.65, 1, 1]
                    }}
                    transition={{ duration: 1.15, ease: 'easeOut' }}
                  >
                    <path
                      d="M 4 -2 C -8 -24, -30 -24, -30 -8 C -30 4, -12 6, 4 -2 Z"
                      fill="url(#wingShimmer)"
                      stroke="url(#goodbeeGold)"
                      strokeWidth="4.2"
                      strokeLinejoin="round"
                    />
                  </motion.g>

                  {/* Lower Wing (flutters in 3D during flight, settles on landing) */}
                  <motion.g
                    style={{ originX: '4px', originY: '4px' }}
                    animate={{
                      rotate: [0, 24, -14, 22, -12, 16, -8, 0],
                      scaleY: [1, 0.55, 1.05, 0.5, 1.05, 0.65, 1, 1]
                    }}
                    transition={{ duration: 1.15, ease: 'easeOut' }}
                  >
                    <path
                      d="M 4 2 C -8 24, -30 24, -30 8 C -30 -4, -12 -6, 4 2 Z"
                      fill="url(#wingShimmer)"
                      stroke="url(#goodbeeGold)"
                      strokeWidth="4.2"
                      strokeLinejoin="round"
                    />
                  </motion.g>

                  {/* Striped Abdomen */}
                  <path
                    d="M -26 0 C -26 -10, -10 -14, 6 -11 C 12 -9, 14 -5, 14 0 C 14 5, 12 9, 6 11 C -10 14, -26 10, -26 0 Z"
                    fill="#FFFDF9"
                    stroke="url(#goodbeeGold)"
                    strokeWidth="4.2"
                    strokeLinejoin="round"
                  />
                  {/* Honey/Gold Body Stripes */}
                  <path d="M -14 -10.5 L -14 10.5" stroke="url(#goodbeeGold)" strokeWidth="4.2" strokeLinecap="round" />
                  <path d="M -4 -12 L -4 12" stroke="url(#goodbeeGold)" strokeWidth="4.2" strokeLinecap="round" />
                  <path d="M 6 -10 L 6 10" stroke="url(#goodbeeGold)" strokeWidth="3.8" strokeLinecap="round" />

                  {/* Head */}
                  <circle
                    cx="18"
                    cy="0"
                    r="7.5"
                    fill="#FFFDF9"
                    stroke="url(#goodbeeGold)"
                    strokeWidth="4"
                  />

                  {/* Curved Antennae */}
                  <path
                    d="M 22 -5 C 27 -13, 33 -13, 35 -9"
                    stroke="url(#goodbeeGold)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 22 5 C 27 13, 33 13, 35 9"
                    stroke="url(#goodbeeGold)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </g>
              </svg>
            </motion.div>
          </motion.div>
        </div>

        {/* Brand Wordmark */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-1.5"
        >
          <h1 className="font-serif text-3xl sm:text-4xl tracking-[0.14em] font-semibold text-[#1A1918]">
            GoodBee
          </h1>
          <p className="text-[11px] uppercase tracking-[0.26em] text-[#5B0868] font-bold">
            100% Natural Skincare
          </p>
        </motion.div>
      </div>
    </div>
  );
}
