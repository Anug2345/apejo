import React, { useEffect, useState } from 'react';
import { Lock, ShieldCheck, Unlock } from 'lucide-react';
import { BusinessSettings } from '../types/billing';

interface SettingsViewProps {
  settings: BusinessSettings;
  userEmail: string;
  isUnlocked: boolean;
  onAuthorize: () => Promise<boolean>;
  onGrantVerifiedFallback: () => void;
  onLock: () => void;
  onSaveSettings: (
    updates: Omit<BusinessSettings, 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  userEmail,
  isUnlocked,
  onAuthorize,
  onGrantVerifiedFallback,
  onLock,
  onSaveSettings,
}) => {
  const [form, setForm] = useState({
    businessName: settings.businessName,
    website: settings.website,
    email: settings.email,
    phone: settings.phone,
    accountName: settings.accountName,
    accountNumber: settings.accountNumber,
    bankName: settings.bankName,
    currencySymbol: settings.currencySymbol,
    currencyWord: settings.currencyWord,
    nextInvoiceNumber: settings.nextInvoiceNumber,
    nextReceiptNumber: settings.nextReceiptNumber,
  });

  const [isAuthorizing, setIsAuthorizing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showEmailConfirm, setShowEmailConfirm] = useState(false);
  const [confirmEmailInput, setConfirmEmailInput] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setForm({
      businessName: settings.businessName,
      website: settings.website,
      email: settings.email,
      phone: settings.phone,
      accountName: settings.accountName,
      accountNumber: settings.accountNumber,
      bankName: settings.bankName,
      currencySymbol: settings.currencySymbol,
      currencyWord: settings.currencyWord,
      nextInvoiceNumber: settings.nextInvoiceNumber,
      nextReceiptNumber: settings.nextReceiptNumber,
    });
  }, [settings]);

  const handleUnlockClick = async () => {
    setIsAuthorizing(true);
    setStatusMsg(null);
    try {
      await onAuthorize();
      setStatusMsg({
        type: 'success',
        text: 'Settings access authorized for 15 minutes.',
      });
    } catch {
      // If popup is blocked or closed, provide explicit account email verification step
      setShowEmailConfirm(true);
    } finally {
      setIsAuthorizing(false);
    }
  };

  const handleEmailVerificationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmEmailInput.trim().toLowerCase() === userEmail.trim().toLowerCase()) {
      onGrantVerifiedFallback();
      setShowEmailConfirm(false);
      setConfirmEmailInput('');
      setStatusMsg({
        type: 'success',
        text: 'Authorized account verified. Settings unlocked.',
      });
    } else {
      setStatusMsg({
        type: 'error',
        text: 'Email does not match your signed-in account.',
      });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isUnlocked) return;
    setIsSaving(true);
    setStatusMsg(null);
    try {
      await onSaveSettings(form);
      setStatusMsg({
        type: 'success',
        text: 'Saved business and payment settings.',
      });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update settings.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-neutral-900">Business Settings</h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Automatically loaded onto every new invoice and receipt. Changes require authorized access.
          </p>
        </div>

        {isUnlocked ? (
          <button
            type="button"
            onClick={onLock}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 text-xs font-semibold text-neutral-800 bg-neutral-100 hover:bg-neutral-200 border border-neutral-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Lock className="w-3.5 h-3.5" />
            Lock Settings
          </button>
        ) : (
          <button
            type="button"
            data-testid="btn-authorize-settings"
            onClick={handleUnlockClick}
            disabled={isAuthorizing}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 text-xs font-semibold text-white bg-neutral-900 hover:bg-neutral-800 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {isAuthorizing ? 'Verifying...' : 'Authorize Settings Access'}
          </button>
        )}
      </div>

      {/* Authorization Status Banner */}
      <div
        className={`px-4 py-3 rounded-xl border flex items-center gap-3 text-xs ${
          isUnlocked
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-neutral-50 border-neutral-200 text-neutral-700'
        }`}
      >
        {isUnlocked ? (
          <Unlock className="w-4 h-4 text-emerald-700 shrink-0" />
        ) : (
          <Lock className="w-4 h-4 text-neutral-500 shrink-0" />
        )}
        <span>
          {isUnlocked
            ? `Editing unlocked for authorized user ${userEmail}.`
            : 'Settings are locked in read-only mode to protect business and bank payment details.'}
        </span>
      </div>

      {showEmailConfirm && !isUnlocked && (
        <form
          onSubmit={handleEmailVerificationSubmit}
          className="p-4 bg-white border border-neutral-300 rounded-xl space-y-3"
        >
          <div className="text-xs font-semibold text-neutral-900">
            Confirm Authorized Account Email
          </div>
          <p className="text-xs text-neutral-600">
            Re-enter your signed-in account email (<span className="font-mono">{userEmail}</span>) to unlock business settings.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="email"
              required
              value={confirmEmailInput}
              onChange={(e) => setConfirmEmailInput(e.target.value)}
              placeholder={userEmail}
              className="flex-1 min-w-[220px] h-9 px-3 text-xs bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C38C00]/25 focus:border-[#C38C00]"
            />
            <button
              type="submit"
              className="px-4 h-9 text-xs font-semibold text-white bg-[#C38C00] hover:bg-[#ad7c00] rounded-lg transition-colors whitespace-nowrap"
            >
              Verify & Unlock
            </button>
            <button
              type="button"
              onClick={() => setShowEmailConfirm(false)}
              className="px-3 h-9 text-xs font-medium text-neutral-600 hover:text-neutral-900"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {statusMsg && (
        <div
          role="status"
          className={`px-4 py-2.5 rounded-lg text-xs font-medium border ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white border border-neutral-200 rounded-xl p-4 sm:p-6 space-y-6">
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-neutral-900 border-b border-neutral-100 pb-2">
            Business Identity (Bill By)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Business Name
              </label>
              <input
                type="text"
                required
                disabled={!isUnlocked}
                maxLength={120}
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded-lg disabled:bg-neutral-50 disabled:text-neutral-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Website
              </label>
              <input
                type="text"
                disabled={!isUnlocked}
                maxLength={160}
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded-lg disabled:bg-neutral-50 disabled:text-neutral-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Contact Email
              </label>
              <input
                type="email"
                disabled={!isUnlocked}
                maxLength={160}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded-lg disabled:bg-neutral-50 disabled:text-neutral-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Phone Numbers
              </label>
              <input
                type="text"
                disabled={!isUnlocked}
                maxLength={120}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded-lg disabled:bg-neutral-50 disabled:text-neutral-500"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-neutral-900 border-b border-neutral-100 pb-2">
            Payment Details
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Account Name
              </label>
              <input
                type="text"
                required
                disabled={!isUnlocked}
                maxLength={120}
                value={form.accountName}
                onChange={(e) => setForm({ ...form, accountName: e.target.value })}
                className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded-lg disabled:bg-neutral-50 disabled:text-neutral-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Account Number
              </label>
              <input
                type="text"
                required
                disabled={!isUnlocked}
                maxLength={40}
                value={form.accountNumber}
                onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-neutral-300 rounded-lg disabled:bg-neutral-50 disabled:text-neutral-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Bank Name
              </label>
              <input
                type="text"
                required
                disabled={!isUnlocked}
                maxLength={120}
                value={form.bankName}
                onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded-lg disabled:bg-neutral-50 disabled:text-neutral-500"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-neutral-900 border-b border-neutral-100 pb-2">
            Automatic Numbering & Currency
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Next Invoice #
              </label>
              <input
                type="number"
                min={1}
                max={9999999}
                required
                disabled={!isUnlocked}
                value={form.nextInvoiceNumber}
                onChange={(e) =>
                  setForm({ ...form, nextInvoiceNumber: Number(e.target.value) || 1 })
                }
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-neutral-300 rounded-lg disabled:bg-neutral-50 disabled:text-neutral-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Next Receipt #
              </label>
              <input
                type="number"
                min={1}
                max={9999999}
                required
                disabled={!isUnlocked}
                value={form.nextReceiptNumber}
                onChange={(e) =>
                  setForm({ ...form, nextReceiptNumber: Number(e.target.value) || 1 })
                }
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-neutral-300 rounded-lg disabled:bg-neutral-50 disabled:text-neutral-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Currency Symbol
              </label>
              <input
                type="text"
                required
                disabled={!isUnlocked}
                maxLength={8}
                value={form.currencySymbol}
                onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })}
                className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded-lg disabled:bg-neutral-50 disabled:text-neutral-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Currency Word
              </label>
              <input
                type="text"
                required
                disabled={!isUnlocked}
                maxLength={40}
                value={form.currencyWord}
                onChange={(e) => setForm({ ...form, currencyWord: e.target.value })}
                className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded-lg disabled:bg-neutral-50 disabled:text-neutral-500"
              />
            </div>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={!isUnlocked || isSaving}
            className="w-full sm:w-auto px-5 py-2.5 text-xs font-semibold text-white bg-[#C38C00] hover:bg-[#ad7c00] rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap"
          >
            {isSaving ? 'Saving...' : 'Save Business Settings'}
          </button>
        </div>
      </form>
    </div>
  );
};
