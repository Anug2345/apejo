import React from 'react';
import { ApejoLogoSvg } from './ApejoLogoSvg';

interface LoginViewProps {
  onSignIn: () => Promise<void>;
  isSigningIn: boolean;
  authError: string | null;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onSignIn,
  isSigningIn,
  authError,
}) => {
  return (
    <div className="min-h-screen bg-[#f8f8f7] flex flex-col justify-center items-center px-6 py-12">
      <div className="w-full max-w-md bg-white border border-neutral-200 rounded-2xl p-8 space-y-6">
        <div>
          <ApejoLogoSvg className="w-36 h-auto" />
          <h1 className="mt-6 text-2xl font-semibold text-neutral-900 tracking-tight">
            Sign in to Billing Workspace
          </h1>
          <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
            Create official Apéjo invoices and receipts on the locked A4 master template, export sharp PDF and PNG files, and manage your document history.
          </p>
        </div>

        {authError && (
          <div
            role="alert"
            className="px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800"
          >
            {authError}
          </div>
        )}

        <button
          type="button"
          data-testid="btn-google-signin"
          onClick={onSignIn}
          disabled={isSigningIn}
          className="w-full h-11 px-5 flex items-center justify-center gap-3 text-sm font-semibold text-white bg-neutral-900 hover:bg-neutral-800 rounded-xl transition-colors disabled:opacity-50"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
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
          {isSigningIn ? 'Signing in...' : 'Continue with Google'}
        </button>

        <div className="pt-4 border-t border-neutral-100 text-xs text-neutral-500">
          Business identity and payment account details are loaded automatically from your protected workspace settings.
        </div>
      </div>
    </div>
  );
};
