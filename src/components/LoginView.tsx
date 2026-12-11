import React from 'react';
import { motion } from 'motion/react';
import { FileImage, Lock, Sparkles } from 'lucide-react';
import { ApejoLogoSvg } from './ApejoLogoSvg';

interface LoginViewProps {
  onSignIn: () => Promise<void>;
  isSigningIn: boolean;
  authError: string | null;
}

const ONBOARDING_STEPS = [
  {
    icon: Lock,
    title: 'Locked A4 Brand Masters',
    description:
      'Every invoice and payment receipt uses the exact Apéjo gold & cream layout automatically.',
  },
  {
    icon: Sparkles,
    title: 'Live Document Preview',
    description:
      'Fill in client, date, and line items on the left while your A4 document updates live.',
  },
  {
    icon: FileImage,
    title: 'Print-Ready PDF & Crisp PNG',
    description:
      'Download sharp, full-page A4 PDFs or high-resolution PNG images with one click.',
  },
];

export const LoginView: React.FC<LoginViewProps> = ({
  onSignIn,
  isSigningIn,
  authError,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="relative min-h-screen bg-[#f8f8f7] flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12 overflow-hidden"
    >
      {/* Subtle warm decorative background aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -right-32 w-[560px] h-[560px] rounded-full opacity-70"
        style={{
          background:
            'radial-gradient(circle, rgba(245,236,224,0.95) 0%, rgba(195,140,0,0.07) 48%, rgba(248,248,247,0) 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-44 -left-32 w-[480px] h-[480px] rounded-full opacity-60"
        style={{
          background:
            'radial-gradient(circle, rgba(228,208,170,0.45) 0%, rgba(248,248,247,0) 70%)',
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-lg bg-white border border-neutral-200/90 rounded-2xl p-6 sm:p-8 shadow-[0_14px_40px_rgba(15,23,42,0.05)] space-y-6"
      >
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <ApejoLogoSvg className="w-32 sm:w-36 h-auto" />
          <h1 className="mt-5 text-2xl sm:text-[26px] font-semibold text-neutral-900 tracking-tight leading-tight">
            Welcome to Apéjo Billing
          </h1>
          <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
            Prepare official Apéjo invoices and payment receipts on our locked A4 master templates in seconds.
          </p>
        </motion.div>

        {/* Animated Onboarding Highlights */}
        <div className="space-y-3 pt-1">
          {ONBOARDING_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  delay: 0.18 + idx * 0.09,
                  duration: 0.45,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={{ x: 3 }}
                className="flex items-start gap-3.5 p-3 rounded-xl bg-[#faf8f5] border border-[#f0e7d8]/80 transition-colors hover:border-[#E4D0AA]"
              >
                <div className="w-8 h-8 rounded-lg bg-[#F5ECE0] text-[#C38C00] flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-neutral-900">{item.title}</div>
                  <div className="text-xs text-neutral-600 mt-0.5 leading-relaxed">
                    {item.description}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {authError && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            role="alert"
            className="px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800"
          >
            {authError}
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.44, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-3"
        >
          <motion.button
            type="button"
            data-testid="btn-google-signin"
            onClick={onSignIn}
            disabled={isSigningIn}
            whileHover={isSigningIn ? undefined : { y: -1 }}
            whileTap={isSigningIn ? undefined : { scale: 0.988 }}
            className="w-full h-11 px-5 flex items-center justify-center gap-3 text-sm font-semibold text-white bg-neutral-900 hover:bg-neutral-800 rounded-xl shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 5.04c1.94 0 3.51.68 4.61 1.72l3.43-3.43C17.95 1.39 15.24 0 12 0 7.31 0 3.26 2.69 1.29 6.61l4 3.1C6.24 6.91 8.88 5.04 12 5.04z"
              />
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.73 2.9c2.18-2.01 3.69-4.97 3.69-8.72z"
              />
              <path
                fill="#FBBC05"
                d="M5.29 14.29c-.24-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29l-4-3.1C.47 8.23 0 10.06 0 12s.47 3.77 1.29 5.39l4-3.1z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.73-2.9c-1.08.72-2.45 1.16-4.2 1.16-3.12 0-5.76-1.87-6.71-4.67l-4 3.1C3.26 21.31 7.31 24 12 24z"
              />
            </svg>
            <span>{isSigningIn ? 'Signing in...' : 'Continue with Google'}</span>
          </motion.button>

          <div className="pt-2 border-t border-neutral-100 text-xs text-neutral-500 leading-relaxed">
            Business details and bank payment accounts are preloaded automatically from your protected settings.
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
};
