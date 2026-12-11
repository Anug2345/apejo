import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import {
  FilePlus2,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from './context/AuthContext';
import {
  deleteBillingDocument,
  deleteBillingDocuments,
  listUserDocuments,
  recordDocumentExport,
  saveBillingDocument,
  updateBusinessSettings,
  voidBillingDocument,
} from './lib/billingService';
import {
  amountToWords,
  computeNextSequence,
  formatOrdinalDate,
  getExportFilename,
  padDocumentNumber,
} from './lib/numberToWords';
import { BillingDocument, BusinessSettings, DocumentType } from './types/billing';
import { ApejoLogoSvg } from './components/ApejoLogoSvg';
import { SplashScreen } from './components/SplashScreen';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { DocumentEditor } from './components/DocumentEditor';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';
import { ApejoDocumentTemplate } from './components/ApejoDocumentTemplate';
import { exportDocumentAsPdf, exportDocumentAsPng } from './lib/exportDocument';

type WorkspaceView = 'dashboard' | 'editor' | 'history' | 'settings';

function createFreshDraft(
  ownerId: string,
  docType: DocumentType,
  settings: BusinessSettings
): BillingDocument {
  const now = new Date();
  const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const docDate = formatOrdinalDate(iso);
  const seq = docType === 'invoice' ? settings.nextInvoiceNumber : settings.nextReceiptNumber;

  return {
    ownerId,
    docType,
    docNumber: padDocumentNumber(seq),
    docDate,
    docDateIso: iso,
    customerName: '',
    customerDetails: '',
    billBy: {
      businessName: settings.businessName,
      website: settings.website,
      email: settings.email,
      phone: settings.phone,
    },
    paymentDetail: {
      accountName: settings.accountName,
      accountNumber: settings.accountNumber,
      bankName: settings.bankName,
      ...(docType === 'receipt' ? { paymentMethod: 'Bank Transfer' } : {}),
    },
    lineItems: [
      {
        id: `item-${Date.now()}`,
        description: '',
        quantity: 1,
        unit: 'unit',
        rate: 0,
      },
    ],
    totalAmount: 0,
    totalInWords: amountToWords(0, settings.currencyWord),
    status: 'draft',
    notes: '',
    lastExportFormat: 'none',
  };
}

export default function App() {
  const {
    authReady,
    user,
    businessSettings,
    authError,
    isSigningIn,
    settingsUnlockedUntil,
    signInWithGoogle,
    authorizeSettingsAccess,
    lockSettingsAccess,
    signOutUser,
    setBusinessSettings,
  } = useAuth();

  const [activeView, setActiveView] = useState<WorkspaceView>('dashboard');
  const [documents, setDocuments] = useState<BillingDocument[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [editorDraft, setEditorDraft] = useState<BillingDocument | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [fallbackUnlockUntil, setFallbackUnlockUntil] = useState(0);
  const [minSplashDone, setMinSplashDone] = useState(false);
  const [quickExportNotice, setQuickExportNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Off-screen export mount for quick-downloading documents from Dashboard or History
  const [quickExportDoc, setQuickExportDoc] = useState<BillingDocument | null>(null);
  const quickExportRef = useRef<HTMLDivElement>(null);

  const isSettingsUnlocked =
    Math.max(settingsUnlockedUntil, fallbackUnlockUntil) > Date.now();

  useEffect(() => {
    const timer = window.setTimeout(() => setMinSplashDone(true), 950);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!quickExportNotice) return;
    const timer = window.setTimeout(() => setQuickExportNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [quickExportNotice]);

  const refreshDocuments = useCallback(async (uid: string) => {
    setIsLoadingDocs(true);
    try {
      const list = await listUserDocuments(uid);
      setDocuments(list);
    } finally {
      setIsLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    if (authReady && user) {
      refreshDocuments(user.uid);
    } else if (authReady && !user) {
      setDocuments([]);
      setEditorDraft(null);
      setActiveView('dashboard');
    }
  }, [authReady, user, refreshDocuments]);

  const generatedInvoiceCount = documents.filter((d) => d.docType === 'invoice').length;
  const generatedReceiptCount = documents.filter((d) => d.docType === 'receipt').length;
  const nextAutoInvoiceSeq = computeNextSequence(documents, 'invoice');
  const nextAutoReceiptSeq = computeNextSequence(documents, 'receipt');

  const effectiveSettings: BusinessSettings | null = businessSettings
    ? {
        ...businessSettings,
        nextInvoiceNumber: nextAutoInvoiceSeq,
        nextReceiptNumber: nextAutoReceiptSeq,
      }
    : null;

  const handleStartNewDocument = (docType: DocumentType) => {
    if (!user || !effectiveSettings) return;
    setEditorDraft(createFreshDraft(user.uid, docType, effectiveSettings));
    setActiveView('editor');
    setMobileMenuOpen(false);
  };

  const handleOpenDocument = (docItem: BillingDocument) => {
    setEditorDraft({ ...docItem });
    setActiveView('editor');
    setMobileMenuOpen(false);
  };

  const handleSaveDocument = async (
    docToSave: BillingDocument,
    options?: { exportFormat?: 'pdf' | 'png' }
  ): Promise<BillingDocument> => {
    if (!user || !effectiveSettings) {
      throw new Error('Workspace session is not ready.');
    }

    const { savedDoc, nextSettings } = await saveBillingDocument(
      user.uid,
      docToSave,
      effectiveSettings,
      {
        incrementCounterIfNew: !docToSave.id,
        exportFormat: options?.exportFormat,
        targetStatus: options?.exportFormat ? 'downloaded' : 'issued',
      }
    );

    setBusinessSettings(nextSettings);
    await refreshDocuments(user.uid);
    return savedDoc;
  };

  const handleQuickExport = async (docItem: BillingDocument, format: 'pdf' | 'png') => {
    setQuickExportNotice(null);
    setQuickExportDoc(docItem);
    try {
      // Wait two animation frames so the off-screen template mounts with exact data
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

      const node = quickExportRef.current;
      if (!node) {
        throw new Error('Document preview was not ready to export.');
      }

      const filename = getExportFilename(docItem.docType, docItem.docNumber, format);
      if (format === 'pdf') {
        await exportDocumentAsPdf(node, filename);
      } else {
        await exportDocumentAsPng(node, filename);
      }

      if (docItem.id && docItem.status !== 'voided') {
        await recordDocumentExport(docItem.id, format);
        if (user) {
          await refreshDocuments(user.uid);
        }
      }
      setQuickExportNotice({
        type: 'success',
        text: `Downloaded ${filename}.`,
      });
    } catch (err) {
      setQuickExportNotice({
        type: 'error',
        text: err instanceof Error ? err.message : `Failed to export ${format.toUpperCase()}.`,
      });
    } finally {
      setQuickExportDoc(null);
    }
  };

  const handleVoidDocument = async (docId: string) => {
    await voidBillingDocument(docId);
    if (user) await refreshDocuments(user.uid);
  };

  const handleDeleteDocument = async (docId: string) => {
    await deleteBillingDocument(docId);
    setEditorDraft((prev) => (prev?.id === docId ? { ...prev, id: undefined } : prev));
    if (user) await refreshDocuments(user.uid);
    setQuickExportNotice({
      type: 'success',
      text: 'Deleted document from history.',
    });
  };

  const handleDeleteDocuments = async (docIds: string[]) => {
    await deleteBillingDocuments(docIds);
    const idSet = new Set(docIds);
    setEditorDraft((prev) => (prev?.id && idSet.has(prev.id) ? { ...prev, id: undefined } : prev));
    if (user) await refreshDocuments(user.uid);
    setQuickExportNotice({
      type: 'success',
      text: `Deleted ${docIds.length} ${docIds.length === 1 ? 'document' : 'documents'} from history.`,
    });
  };

  const handleSaveBusinessSettings = async (
    updates: Omit<BusinessSettings, 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user) return;
    const saved = await updateBusinessSettings(user.uid, updates);
    setBusinessSettings(saved);
  };

  const showSplash = !authReady || !minSplashDone;

  if (showSplash || !user || !businessSettings) {
    return (
      <MotionConfig reducedMotion="user">
        <AnimatePresence mode="wait">
          {showSplash ? (
            <SplashScreen key="splash" />
          ) : (
            <LoginView
              key="onboarding"
              onSignIn={signInWithGoogle}
              isSigningIn={isSigningIn}
              authError={authError}
            />
          )}
        </AnimatePresence>
      </MotionConfig>
    );
  }

  const pageTitle =
    activeView === 'dashboard'
      ? 'Dashboard'
      : activeView === 'editor'
        ? editorDraft?.docType === 'receipt'
          ? 'Payment Receipt Editor'
          : 'Invoice Editor'
        : activeView === 'history'
          ? 'Document History'
          : 'Business Settings';

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-[#f8f8f7] flex flex-col lg:flex-row">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-black/35 backdrop-blur-[1px] lg:hidden"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 lg:w-60 bg-white border-r border-neutral-200 flex flex-col justify-between transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-5 border-b border-neutral-200 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setActiveView('dashboard');
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-2 text-left"
            >
              <ApejoLogoSvg className="w-24 h-auto" />
            </button>
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 text-neutral-500 hover:text-neutral-900"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            <button
              type="button"
              onClick={() => {
                setActiveView('dashboard');
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeView === 'dashboard'
                  ? 'bg-neutral-100 text-neutral-900'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              Dashboard
            </button>

            <button
              type="button"
              onClick={() => handleStartNewDocument('invoice')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeView === 'editor' && editorDraft?.docType === 'invoice'
                  ? 'bg-neutral-100 text-neutral-900'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
              }`}
            >
              <FilePlus2 className="w-4 h-4 shrink-0" />
              Create Invoice
            </button>

            <button
              type="button"
              onClick={() => handleStartNewDocument('receipt')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeView === 'editor' && editorDraft?.docType === 'receipt'
                  ? 'bg-neutral-100 text-neutral-900'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
              }`}
            >
              <Receipt className="w-4 h-4 shrink-0" />
              Create Receipt
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveView('history');
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeView === 'history'
                  ? 'bg-neutral-100 text-neutral-900'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
              }`}
            >
              <History className="w-4 h-4 shrink-0" />
              Document History
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveView('settings');
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeView === 'settings'
                  ? 'bg-neutral-100 text-neutral-900'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" />
              Business Settings
            </button>
          </nav>
        </div>

        <div className="p-4 border-t border-neutral-200 space-y-3">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-neutral-900 truncate">
              {user.displayName || 'Workspace User'}
            </div>
            <div className="text-[11px] text-neutral-500 truncate">
              {user.email}
            </div>
          </div>
          <button
            type="button"
            onClick={signOutUser}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 bg-white/95 backdrop-blur-sm border-b border-neutral-200 flex items-center justify-between gap-3 sm:gap-8 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1.5 text-neutral-600 hover:text-neutral-900 rounded-lg hover:bg-neutral-100 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-neutral-400 hidden sm:inline shrink-0">Apéjo</span>
              <span className="text-neutral-300 hidden sm:inline shrink-0">/</span>
              <h1 className="font-semibold text-neutral-900 truncate">{pageTitle}</h1>
            </div>
          </div>

          <div className="shrink-0">
            {activeView !== 'editor' ? (
              <button
                type="button"
                onClick={() => handleStartNewDocument('invoice')}
                className="px-3.5 sm:px-4 py-2 text-xs font-semibold text-white bg-[#C38C00] hover:bg-[#ad7c00] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Create Invoice
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveView('dashboard')}
                className="px-3.5 sm:px-4 py-2 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Back to Dashboard
              </button>
            )}
          </div>
        </header>

        {quickExportNotice && activeView !== 'editor' && (
          <div className="px-4 sm:px-6 pt-4 max-w-6xl w-full mx-auto">
            <div
              role="status"
              className={`px-4 py-2.5 rounded-lg text-xs font-medium border ${
                quickExportNotice.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {quickExportNotice.text}
            </div>
          </div>
        )}

        {/* Active View Content */}
        <main className="flex-1 min-w-0">
          {activeView === 'dashboard' && effectiveSettings && (
            <DashboardView
              documents={documents}
              settings={effectiveSettings}
              isLoading={isLoadingDocs}
              onCreateInvoice={() => handleStartNewDocument('invoice')}
              onCreateReceipt={() => handleStartNewDocument('receipt')}
              onOpenDocument={handleOpenDocument}
              onQuickExport={handleQuickExport}
              onViewHistory={() => setActiveView('history')}
            />
          )}

          {activeView === 'editor' && editorDraft && effectiveSettings && (
            <DocumentEditor
              draft={editorDraft}
              settings={effectiveSettings}
              generatedCount={
                editorDraft.docType === 'receipt'
                  ? generatedReceiptCount
                  : generatedInvoiceCount
              }
              onChange={setEditorDraft}
              onSave={handleSaveDocument}
              onStartNew={() => handleStartNewDocument(editorDraft.docType)}
              onOpenSettings={() => setActiveView('settings')}
            />
          )}

          {activeView === 'history' && effectiveSettings && (
            <HistoryView
              documents={documents}
              settings={effectiveSettings}
              isLoading={isLoadingDocs}
              onOpenDocument={handleOpenDocument}
              onQuickExport={handleQuickExport}
              onVoidDocument={handleVoidDocument}
              onDeleteDocument={handleDeleteDocument}
              onDeleteDocuments={handleDeleteDocuments}
              onCreateInvoice={() => handleStartNewDocument('invoice')}
            />
          )}

          {activeView === 'settings' && effectiveSettings && (
            <SettingsView
              settings={effectiveSettings}
              userEmail={user.email || ''}
              isUnlocked={isSettingsUnlocked}
              onAuthorize={authorizeSettingsAccess}
              onGrantVerifiedFallback={() =>
                setFallbackUnlockUntil(Date.now() + 15 * 60 * 1000)
              }
              onLock={() => {
                lockSettingsAccess();
                setFallbackUnlockUntil(0);
              }}
              onSaveSettings={handleSaveBusinessSettings}
            />
          )}
        </main>
      </div>

      {/* Off-screen unscaled template mount for quick-exports from Dashboard & History */}
      {quickExportDoc && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-12000px',
            top: 0,
            width: '794px',
            pointerEvents: 'none',
            zIndex: -50,
          }}
        >
          <ApejoDocumentTemplate
            ref={quickExportRef}
            document={quickExportDoc}
            currencySymbol={businessSettings.currencySymbol}
          />
        </div>
      )}
    </div>
    </MotionConfig>
  );
}
