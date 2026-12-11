import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  FileImage,
  FileText,
  Lock,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { BillingDocument, BusinessSettings, LineItem } from '../types/billing';
import {
  amountToWords,
  formatCurrencyNumber,
  formatOrdinalDate,
  getExportFilename,
  padDocumentNumber,
} from '../lib/numberToWords';
import { ApejoDocumentTemplate } from './ApejoDocumentTemplate';
import { exportDocumentAsPdf, exportDocumentAsPng } from '../lib/exportDocument';

interface DocumentEditorProps {
  draft: BillingDocument;
  settings: BusinessSettings;
  generatedCount?: number;
  onChange: (updated: BillingDocument) => void;
  onSave: (
    docToSave: BillingDocument,
    options?: { exportFormat?: 'pdf' | 'png' }
  ) => Promise<BillingDocument>;
  onStartNew?: () => void;
  onOpenSettings: () => void;
}

interface NumericInputProps {
  value: number;
  onChangeValue: (val: number) => void;
  placeholder?: string;
  min?: number;
  className?: string;
  testId?: string;
}

const NumericInput: React.FC<NumericInputProps> = ({
  value,
  onChangeValue,
  placeholder = '0',
  min = 0,
  className = '',
  testId,
}) => {
  const [focused, setFocused] = useState(false);
  const [rawText, setRawText] = useState(value === 0 ? '' : String(value));

  useEffect(() => {
    if (!focused) {
      setRawText(value === 0 ? '' : String(value));
    }
  }, [value, focused]);

  return (
    <input
      data-testid={testId}
      type="number"
      min={min}
      step="any"
      value={focused ? rawText : value === 0 ? '' : String(value)}
      placeholder={placeholder}
      onFocus={() => {
        setFocused(true);
        setRawText(value === 0 ? '' : String(value));
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = Math.max(min, Number(rawText) || 0);
        onChangeValue(parsed);
      }}
      onChange={(e) => {
        const next = e.target.value;
        setRawText(next);
        onChangeValue(Math.max(min, Number(next) || 0));
      }}
      className={className}
    />
  );
};

export const DocumentEditor: React.FC<DocumentEditorProps> = ({
  draft,
  settings,
  generatedCount = 0,
  onChange,
  onSave,
  onStartNew,
  onOpenSettings,
}) => {
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const scaledTemplateRef = useRef<HTMLDivElement>(null);
  const exportTemplateRef = useRef<HTMLDivElement>(null);
  const downloadMenuRef = useRef<HTMLDivElement>(null);

  const [fitScale, setFitScale] = useState(0.72);
  const [docHeightPx, setDocHeightPx] = useState(1123);
  const [zoomMode, setZoomMode] = useState<'fit' | '75' | '100'>('fit');
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState<'pdf' | 'png' | null>(null);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const [manualNumberEdited, setManualNumberEdited] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;

    const updateScale = () => {
      const horizontalPad = el.clientWidth < 640 ? 24 : 48;
      const available = el.clientWidth - horizontalPad;
      if (available > 0) {
        setFitScale(Math.min(1, Math.max(0.28, available / 794)));
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [mobileTab]);

  useEffect(() => {
    const el = scaledTemplateRef.current;
    if (!el) return;

    const updateHeight = () => {
      const h = Math.max(1123, Math.ceil(el.scrollHeight));
      setDocHeightPx(h);
    };

    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [draft, mobileTab]);

  useEffect(() => {
    if (!downloadMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (downloadMenuRef.current && !downloadMenuRef.current.contains(e.target as Node)) {
        setDownloadMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDownloadMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [downloadMenuOpen]);

  const activeScale = zoomMode === 'fit' ? fitScale : zoomMode === '75' ? 0.75 : 1;

  const recalculateDocument = (
    nextPartial: Partial<BillingDocument>,
    nextItems?: LineItem[]
  ): BillingDocument => {
    const items = nextItems ?? draft.lineItems;
    const totalAmount = items.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.rate) || 0),
      0
    );
    const totalInWords = amountToWords(totalAmount, settings.currencyWord);
    return {
      ...draft,
      ...nextPartial,
      lineItems: items,
      totalAmount,
      totalInWords,
    };
  };

  const handleDateIsoChange = (iso: string) => {
    const formatted = formatOrdinalDate(iso);
    onChange(
      recalculateDocument({
        docDateIso: iso,
        docDate: formatted || draft.docDate,
      })
    );
  };

  const handleItemChange = (index: number, patch: Partial<LineItem>) => {
    const nextItems = draft.lineItems.map((item, i) =>
      i === index ? { ...item, ...patch } : item
    );
    onChange(recalculateDocument({}, nextItems));
  };

  const handleAddItem = () => {
    if (draft.lineItems.length >= 20) return;
    const nextItems: LineItem[] = [
      ...draft.lineItems,
      {
        id: `item-${Date.now()}-${draft.lineItems.length + 1}`,
        description: '',
        quantity: 1,
        unit: 'unit',
        rate: 0,
      },
    ];
    onChange(recalculateDocument({}, nextItems));
  };

  const handleRemoveItem = (index: number) => {
    if (draft.lineItems.length <= 1) return;
    const nextItems = draft.lineItems.filter((_, i) => i !== index);
    onChange(recalculateDocument({}, nextItems));
  };

  const handleSaveOnly = async () => {
    setIsSaving(true);
    setFeedback(null);
    try {
      const saved = await onSave(draft);
      onChange(saved);
      setFeedback({
        type: 'success',
        text: `${draft.docType === 'invoice' ? 'Invoice' : 'Receipt'} ${saved.docNumber} saved to history.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save document.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleExport = async (format: 'pdf' | 'png') => {
    setDownloadMenuOpen(false);
    const node = exportTemplateRef.current;
    if (!node) return;

    setIsExporting(format);
    setFeedback(null);

    try {
      const filename = getExportFilename(draft.docType, draft.docNumber, format);
      if (format === 'pdf') {
        await exportDocumentAsPdf(node, filename);
      } else {
        await exportDocumentAsPng(node, filename);
      }

      const saved = await onSave(draft, { exportFormat: format });
      onChange(saved);
      setFeedback({
        type: 'success',
        text: `Downloaded ${filename} and saved to history.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : `Failed to export ${format.toUpperCase()}.`,
      });
    } finally {
      setIsExporting(null);
    }
  };

  const isReceipt = draft.docType === 'receipt';
  const docLabel = isReceipt ? 'receipt' : 'invoice';
  const defaultAutoNumber = padDocumentNumber(
    isReceipt ? settings.nextReceiptNumber : settings.nextInvoiceNumber
  );

  // Reset manual-edit tracking when switching between document types or loading a saved record
  useEffect(() => {
    setManualNumberEdited(false);
  }, [draft.id, draft.docType]);

  // If the user opened an unsaved draft before Firestore history finished loading,
  // keep its auto-generated number synced with the computed sequence unless edited manually.
  useEffect(() => {
    if (!draft.id && !manualNumberEdited && draft.docNumber !== defaultAutoNumber) {
      onChange({
        ...draft,
        docNumber: defaultAutoNumber,
      });
    }
  }, [draft, defaultAutoNumber, manualNumberEdited, onChange]);

  const handleAutoGenerateNumber = () => {
    setManualNumberEdited(false);
    onChange(recalculateDocument({ docNumber: defaultAutoNumber }));
  };

  return (
    <div className="flex flex-col xl:flex-row min-h-[calc(100vh-64px)] xl:h-[calc(100vh-64px)] xl:overflow-hidden">
      {/* Mobile & Tablet Switcher Bar (< 1280px) */}
      <div className="xl:hidden sticky top-16 z-10 bg-white border-b border-neutral-200 px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="grid grid-cols-2 p-1 bg-neutral-100 rounded-lg w-full max-w-[260px]">
          <button
            type="button"
            onClick={() => setMobileTab('edit')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              mobileTab === 'edit'
                ? 'bg-white text-neutral-900 shadow-sm'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Edit Details
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('preview')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              mobileTab === 'preview'
                ? 'bg-white text-neutral-900 shadow-sm'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Live A4 Preview
          </button>
        </div>

        <div className="text-right shrink-0">
          <div className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider">
            Total
          </div>
          <div className="text-xs font-mono font-semibold text-neutral-900 tabular-nums">
            {settings.currencySymbol}
            {formatCurrencyNumber(draft.totalAmount)}
          </div>
        </div>
      </div>

      {/* LEFT PANEL: Structured Data Inputs ONLY */}
      <section
        aria-label="Document information inputs"
        className={`w-full xl:w-[450px] 2xl:w-[500px] shrink-0 bg-white xl:border-r border-neutral-200 flex-col xl:h-full xl:overflow-hidden ${
          mobileTab === 'edit' ? 'flex' : 'hidden xl:flex'
        }`}
      >
        <div className="p-4 sm:p-6 space-y-6 flex-1 xl:overflow-y-auto">
          <div className="flex items-center justify-between gap-3 border-b border-neutral-100 pb-4">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-neutral-900">
                {isReceipt ? 'Payment Receipt Details' : 'Invoice Details'}
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Enter document data below. Template layout and styling are locked.
              </p>
            </div>
            <span className="text-xs font-mono text-neutral-500 tabular-nums shrink-0">
              {draft.id ? 'Saved' : 'Unsaved'}
            </span>
          </div>

          {feedback && (
            <div
              role="status"
              className={`px-3.5 py-2.5 rounded-lg text-xs font-medium border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Document Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="doc-number-input"
                  className="text-xs font-medium text-neutral-700"
                >
                  {isReceipt ? 'Receipt Number' : 'Invoice Number'}
                </label>
                <button
                  type="button"
                  data-testid="btn-auto-generate-number"
                  onClick={handleAutoGenerateNumber}
                  title={`Set to next auto-generated number (${defaultAutoNumber})`}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#a37500] hover:underline whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3 h-3" />
                  Auto ({defaultAutoNumber})
                </button>
              </div>
              <input
                id="doc-number-input"
                data-testid="input-doc-number"
                type="text"
                maxLength={24}
                value={draft.docNumber}
                onChange={(e) => {
                  setManualNumberEdited(true);
                  onChange(
                    recalculateDocument({
                      docNumber: e.target.value.replace(/[^a-zA-Z0-9\-]/g, ''),
                    })
                  );
                }}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C38C00]/25 focus:border-[#C38C00]"
              />
              <p className="mt-1 text-[11px] text-neutral-500">
                {draft.id
                  ? `Saved ${docLabel} · Next auto: ${defaultAutoNumber}`
                  : draft.docNumber === defaultAutoNumber
                    ? `Auto-generated from ${generatedCount} ${docLabel}${generatedCount === 1 ? '' : 's'} generated`
                    : `Manual override · Next auto is ${defaultAutoNumber}`}
              </p>
            </div>

            <div>
              <label
                htmlFor="doc-date-iso-input"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                {isReceipt ? 'Receipt Date' : 'Invoice Date'}
              </label>
              <input
                id="doc-date-iso-input"
                data-testid="input-doc-date-iso"
                type="date"
                value={draft.docDateIso}
                onChange={(e) => handleDateIsoChange(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C38C00]/25 focus:border-[#C38C00]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="doc-date-text-input"
              className="block text-xs font-medium text-neutral-700 mb-1.5"
            >
              Formatted Document Date
            </label>
            <input
              id="doc-date-text-input"
              data-testid="input-doc-date"
              type="text"
              maxLength={60}
              value={draft.docDate}
              onChange={(e) => onChange(recalculateDocument({ docDate: e.target.value }))}
              placeholder="e.g. 10th December, 2026"
              className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C38C00]/25 focus:border-[#C38C00]"
            />
          </div>

          {/* Bill To / Customer Info */}
          <div className="space-y-3 pt-2 border-t border-neutral-100">
            <div>
              <label
                htmlFor="customer-name-input"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Bill To (Customer Name)
              </label>
              <input
                id="customer-name-input"
                data-testid="input-customer-name"
                type="text"
                maxLength={160}
                value={draft.customerName}
                onChange={(e) => onChange(recalculateDocument({ customerName: e.target.value }))}
                placeholder="Enter client or company name"
                className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C38C00]/25 focus:border-[#C38C00]"
              />
            </div>

            <div>
              <label
                htmlFor="customer-details-input"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Customer Contact or Address (Optional)
              </label>
              <textarea
                id="customer-details-input"
                data-testid="input-customer-details"
                rows={2}
                maxLength={400}
                value={draft.customerDetails}
                onChange={(e) =>
                  onChange(recalculateDocument({ customerDetails: e.target.value }))
                }
                placeholder="Optional client email, phone, or billing address"
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C38C00]/25 focus:border-[#C38C00] resize-none"
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-3 pt-2 border-t border-neutral-100">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-neutral-900">
                Line Items ({draft.lineItems.length}/20)
              </h3>
              <button
                type="button"
                data-testid="btn-add-line-item"
                onClick={handleAddItem}
                disabled={draft.lineItems.length >= 20}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-neutral-800 bg-neutral-100 hover:bg-neutral-200 rounded-md transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Item
              </button>
            </div>

            <div className="space-y-3">
              {draft.lineItems.map((item, idx) => {
                const lineAmount = (Number(item.quantity) || 0) * (Number(item.rate) || 0);
                return (
                  <div
                    key={item.id || idx}
                    className="p-3.5 rounded-lg border border-neutral-200 bg-neutral-50/70 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-neutral-600">
                        Item {idx + 1}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono font-semibold text-neutral-900 tabular-nums">
                          {settings.currencySymbol}
                          {formatCurrencyNumber(lineAmount)}
                        </span>
                        {draft.lineItems.length > 1 && (
                          <button
                            type="button"
                            aria-label={`Remove item ${idx + 1}`}
                            onClick={() => handleRemoveItem(idx)}
                            className="p-1 text-neutral-400 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                        Service Description
                      </label>
                      <textarea
                        data-testid={`input-item-desc-${idx}`}
                        rows={2}
                        maxLength={400}
                        value={item.description}
                        onChange={(e) =>
                          handleItemChange(idx, { description: e.target.value })
                        }
                        placeholder="Describe service or ticket item"
                        className="w-full px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C38C00]/25 focus:border-[#C38C00]"
                      />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                          Qty
                        </label>
                        <NumericInput
                          testId={`input-item-qty-${idx}`}
                          value={item.quantity}
                          placeholder="0"
                          onChangeValue={(quantity) => handleItemChange(idx, { quantity })}
                          className="w-full h-9 px-2.5 text-sm font-mono tabular-nums bg-white border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C38C00]/25 focus:border-[#C38C00]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                          Unit
                        </label>
                        <input
                          data-testid={`input-item-unit-${idx}`}
                          type="text"
                          maxLength={32}
                          value={item.unit}
                          onChange={(e) => handleItemChange(idx, { unit: e.target.value })}
                          placeholder="unit"
                          className="w-full h-9 px-2.5 text-sm bg-white border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C38C00]/25 focus:border-[#C38C00]"
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                          {isReceipt
                            ? `Unit Price (${settings.currencySymbol})`
                            : `Rate (${settings.currencySymbol})`}
                        </label>
                        <NumericInput
                          testId={`input-item-rate-${idx}`}
                          value={item.rate}
                          placeholder="0"
                          onChangeValue={(rate) => handleItemChange(idx, { rate })}
                          className="w-full h-9 px-2.5 text-sm font-mono tabular-nums bg-white border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C38C00]/25 focus:border-[#C38C00]"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Optional Note */}
          <div>
            <label
              htmlFor="doc-notes-input"
              className="block text-xs font-medium text-neutral-700 mb-1.5"
            >
              Document Note (Optional)
            </label>
            <input
              id="doc-notes-input"
              type="text"
              maxLength={300}
              value={draft.notes}
              onChange={(e) => onChange(recalculateDocument({ notes: e.target.value }))}
              placeholder="Optional note"
              className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C38C00]/25 focus:border-[#C38C00]"
            />
          </div>

          {/* Locked Business & Payment Summary (loaded from saved settings) */}
          <div className="p-3.5 rounded-lg bg-neutral-50 border border-neutral-200 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-700">
                <Lock className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                {isReceipt
                  ? 'Locked Business Identity (Bill By)'
                  : 'Locked Business & Payment Details'}
              </span>
              <button
                type="button"
                onClick={onOpenSettings}
                className="text-xs font-medium text-[#a37500] hover:underline whitespace-nowrap shrink-0"
              >
                Edit in Settings
              </button>
            </div>
            <div className="text-xs text-neutral-600 space-y-0.5 break-words">
              <div>
                <span className="font-medium text-neutral-800">{draft.billBy.businessName}</span>
                {' · '}
                {draft.billBy.email}
              </div>
              {isReceipt ? (
                <div>
                  Payment Status: <span className="font-semibold text-emerald-700">Paid</span> ·{' '}
                  {draft.billBy.phone}
                </div>
              ) : (
                <div>
                  {draft.paymentDetail.accountName} ·{' '}
                  <span className="font-mono tabular-nums">{draft.paymentDetail.accountNumber}</span>
                  {' · '}
                  {draft.paymentDetail.bankName}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Action Bar */}
        <div className="sticky bottom-0 z-10 p-3.5 sm:p-4 border-t border-neutral-200 bg-white flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="btn-save-document"
              onClick={handleSaveOnly}
              disabled={isSaving || isExporting !== null}
              className="inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2.5 text-xs font-semibold text-neutral-800 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              {isSaving ? 'Saving...' : 'Save to History'}
            </button>

            {draft.id && onStartNew && (
              <button
                type="button"
                data-testid="btn-new-after-save"
                onClick={() => {
                  setFeedback(null);
                  setManualNumberEdited(false);
                  onStartNew();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#a37500] bg-[#FAF4E8] hover:bg-[#F3E7CC] border border-[#E4D0AA] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                {isReceipt ? 'New Receipt' : 'New Invoice'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium text-neutral-700 border border-neutral-300 hover:bg-neutral-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Print</span>
            </button>

            <div ref={downloadMenuRef} className="relative">
              <button
                type="button"
                data-testid="btn-download-menu"
                onClick={() => setDownloadMenuOpen((prev) => !prev)}
                disabled={isExporting !== null}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#C38C00] hover:bg-[#ad7c00] rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                {isExporting
                  ? `Exporting ${isExporting.toUpperCase()}...`
                  : 'Download'}
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {downloadMenuOpen && (
                <div className="absolute right-0 bottom-full mb-2 w-60 bg-white border border-neutral-200 rounded-xl shadow-lg py-1.5 z-30">
                  <button
                    type="button"
                    data-testid="btn-download-pdf"
                    onClick={() => handleExport('pdf')}
                    className="w-full px-4 py-2.5 text-left hover:bg-neutral-50 flex items-start gap-3 transition-colors"
                  >
                    <FileText className="w-4 h-4 text-[#C38C00] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-neutral-900">Download PDF</div>
                      <div className="text-[11px] text-neutral-500 font-mono truncate">
                        {getExportFilename(draft.docType, draft.docNumber, 'pdf')}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    data-testid="btn-download-png"
                    onClick={() => handleExport('png')}
                    className="w-full px-4 py-2.5 text-left hover:bg-neutral-50 flex items-start gap-3 transition-colors"
                  >
                    <FileImage className="w-4 h-4 text-[#C38C00] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-neutral-900">Download PNG</div>
                      <div className="text-[11px] text-neutral-500 font-mono truncate">
                        {getExportFilename(draft.docType, draft.docNumber, 'png')}
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* RIGHT PANEL: Live A4 Master Template Preview */}
      <section
        aria-label="Live A4 document preview"
        className={`flex-1 bg-[#efefed] flex-col min-w-0 xl:h-full xl:overflow-hidden ${
          mobileTab === 'preview' ? 'flex' : 'hidden xl:flex'
        }`}
      >
        {/* Preview Toolbar */}
        <div className="px-4 sm:px-6 py-2.5 sm:py-3 bg-white border-b border-neutral-200 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2 text-xs text-neutral-600">
            <span className="font-medium text-neutral-900">Live A4 Preview</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">Master Template Locked</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
            <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg">
              {(['fit', '75', '100'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setZoomMode(mode)}
                  className={`px-2 sm:px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    zoomMode === mode
                      ? 'bg-white text-neutral-900 shadow-sm'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {mode === 'fit' ? 'Fit' : `${mode}%`}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => handleExport('pdf')}
              disabled={isExporting !== null}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-neutral-800 bg-white border border-neutral-300 hover:bg-neutral-50 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <FileText className="w-3.5 h-3.5 text-[#C38C00]" />
              PDF
            </button>
            <button
              type="button"
              onClick={() => handleExport('png')}
              disabled={isExporting !== null}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-neutral-800 bg-white border border-neutral-300 hover:bg-neutral-50 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <FileImage className="w-3.5 h-3.5 text-[#C38C00]" />
              PNG
            </button>
          </div>
        </div>

        {feedback && (
          <div className="xl:hidden px-4 pt-3 shrink-0">
            <div
              role="status"
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {feedback.text}
            </div>
          </div>
        )}

        {/* Scaled Preview Viewport (uses mx-auto so 100% zoom on mobile scrolls cleanly from left edge) */}
        <div
          ref={previewContainerRef}
          className="flex-1 overflow-auto p-3 sm:p-6"
        >
          <div
            className="mx-auto"
            style={{
              width: `${Math.round(794 * activeScale)}px`,
              height: `${Math.ceil(docHeightPx * activeScale)}px`,
            }}
          >
            <div
              ref={scaledTemplateRef}
              style={{
                width: '794px',
                transform: `scale(${activeScale})`,
                transformOrigin: 'top left',
              }}
              className="shadow-[0_12px_36px_rgba(15,23,42,0.12)] ring-1 ring-black/5"
            >
              <ApejoDocumentTemplate
                document={draft}
                currencySymbol={settings.currencySymbol}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Off-screen unscaled master template used for 100% consistent PDF, PNG, and Print exports */}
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
          ref={exportTemplateRef}
          id="apejo-print-target"
          document={draft}
          currencySymbol={settings.currencySymbol}
        />
      </div>
    </div>
  );
};
