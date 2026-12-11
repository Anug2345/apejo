import React from 'react';
import { motion } from 'motion/react';
import { ApejoLogoSvg } from './ApejoLogoSvg';

export const SplashScreen: React.FC = () => {
  return (
    <motion.div
      key="apejo-splash"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.015 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 bg-[#f8f8f7] flex flex-col items-center justify-center px-6 overflow-hidden"
      aria-label="Loading Apéjo Billing Workspace"
    >
      {/* Soft warm ambient background accents */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.1, ease: 'easeOut' }}
        className="pointer-events-none absolute w-[520px] h-[520px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(245,236,224,0.95) 0%, rgba(195,140,0,0.08) 45%, rgba(248,248,247,0) 72%)',
        }}
      />

      <div className="relative flex flex-col items-center text-center max-w-xs w-full">
        {/* Soft halo ring behind logo */}
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.88 }}
          animate={{ opacity: [0.35, 0.65, 0.35], scale: [0.96, 1.03, 0.96] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-6 w-48 h-24 rounded-full bg-[#E4D0AA]/40 blur-2xl"
        />

        {/* Animated Apéjo Logo Entrance */}
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <ApejoLogoSvg className="w-44 sm:w-48 h-auto drop-shadow-xs" />
        </motion.div>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="mt-5 text-xs sm:text-sm font-medium tracking-wide text-neutral-600"
        >
          Billing Workspace
        </motion.p>

        {/* Smooth warm progress shimmer bar */}
        <motion.div
          initial={{ opacity: 0, scaleX: 0.7 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ delay: 0.35, duration: 0.45 }}
          className="mt-6 w-40 h-1 bg-[#E4D0AA]/60 rounded-full overflow-hidden"
        >
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '120%' }}
            transition={{
              duration: 1.35,
              repeat: Infinity,
              ease: [0.4, 0, 0.2, 1],
            }}
            className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#C38C00]/30 via-[#C38C00] to-[#C38C00]/30"
          />
        </motion.div>
      </div>
    </motion.div>
  );
};
