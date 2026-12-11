import React, { useMemo, useState } from 'react';
import { Ban, FileImage, FileText, Search, Trash2 } from 'lucide-react';
import { BillingDocument, BusinessSettings } from '../types/billing';
import { formatCurrencyNumber } from '../lib/numberToWords';

interface HistoryViewProps {
  documents: BillingDocument[];
  settings: BusinessSettings;
  isLoading: boolean;
  onOpenDocument: (doc: BillingDocument) => void;
  onQuickExport: (doc: BillingDocument, format: 'pdf' | 'png') => void;
  onVoidDocument: (docId: string) => Promise<void>;
  onDeleteDocument: (docId: string) => Promise<void>;
  onCreateInvoice: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  documents,
  settings,
  isLoading,
  onOpenDocument,
  onQuickExport,
  onVoidDocument,
  onDeleteDocument,
  onCreateInvoice,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'invoice' | 'receipt'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((d) => {
      if (typeFilter !== 'all' && d.docType !== typeFilter) return false;
      if (!q) return true;
      return (
        d.customerName.toLowerCase().includes(q) ||
        d.docNumber.toLowerCase().includes(q) ||
        d.docDate.toLowerCase().includes(q)
      );
    });
  }, [documents, searchQuery, typeFilter]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-neutral-900">Document History</h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            All saved and exported Apéjo invoices and receipts.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search client or number..."
              className="h-9 pl-9 pr-3 w-full text-xs bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C38C00]/25 focus:border-[#C38C00]"
            />
          </div>

          <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-neutral-100 rounded-lg w-full sm:w-auto">
            {(['all', 'invoice', 'receipt'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setTypeFilter(tab)}
                className={`px-3 py-1.5 sm:py-1 text-xs font-medium rounded-md transition-colors capitalize whitespace-nowrap shrink-0 ${
                  typeFilter === tab
                    ? 'bg-white text-neutral-900 shadow-sm'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {tab === 'all' ? 'All' : `${tab}s`}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="p-4 sm:p-6 space-y-3">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-10 bg-neutral-100 rounded-md animate-pulse" />
            ))}
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-neutral-800">
              {documents.length === 0 ? 'No saved documents yet' : 'No matching documents'}
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              {documents.length === 0
                ? 'Start by creating your first invoice or receipt.'
                : 'Try clearing your search filter.'}
            </p>
            {documents.length === 0 && (
              <button
                type="button"
                onClick={onCreateInvoice}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#C38C00] hover:bg-[#ad7c00] rounded-lg transition-colors"
              >
                Create First Invoice
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile Card List (< md) */}
            <div className="md:hidden divide-y divide-neutral-100">
              {filteredDocs.map((docItem) => {
                const isBusy = busyId === docItem.id;
                const isVoided = docItem.status === 'voided';
                const isConfirmingDelete = confirmDeleteId === docItem.id;

                return (
                  <div key={docItem.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                          <span className="font-mono font-medium text-neutral-900 tabular-nums">
                            {docItem.docNumber}
                          </span>
                          <span className="text-neutral-400">·</span>
                          <span className="text-neutral-600 capitalize">{docItem.docType}</span>
                          <span className="text-neutral-400">·</span>
                          <span
                            className={`font-medium capitalize ${
                              isVoided
                                ? 'text-red-600'
                                : docItem.status === 'downloaded'
                                  ? 'text-emerald-700'
                                  : 'text-neutral-600'
                            }`}
                          >
                            {docItem.status}
                          </span>
                        </div>
                        <div className="mt-1 text-sm font-semibold text-neutral-900 truncate">
                          {docItem.customerName || 'Untitled Client'}
                        </div>
                        <div className="mt-0.5 text-xs text-neutral-500">{docItem.docDate}</div>
                      </div>
                      <div className="text-right font-mono text-sm font-semibold text-neutral-900 tabular-nums shrink-0">
                        {settings.currencySymbol}
                        {formatCurrencyNumber(docItem.totalAmount)}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenDocument(docItem)}
                        className="flex-1 min-w-[80px] py-2 text-xs font-medium text-neutral-800 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors"
                      >
                        {isVoided ? 'View' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickExport(docItem, 'pdf')}
                        className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium text-neutral-700 border border-neutral-200 hover:bg-neutral-50 rounded-lg transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#C38C00]" />
                        PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickExport(docItem, 'png')}
                        className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium text-neutral-700 border border-neutral-200 hover:bg-neutral-50 rounded-lg transition-colors"
                      >
                        <FileImage className="w-3.5 h-3.5 text-[#C38C00]" />
                        PNG
                      </button>
                      {!isVoided && docItem.id && (
                        <button
                          type="button"
                          title="Void Document"
                          disabled={isBusy}
                          onClick={async () => {
                            if (!docItem.id) return;
                            setBusyId(docItem.id);
                            try {
                              await onVoidDocument(docItem.id);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="p-2 text-neutral-500 hover:text-amber-600 border border-neutral-200 rounded-lg transition-colors disabled:opacity-40"
                        >
                          <Ban className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {docItem.id && (
                        isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                if (!docItem.id) return;
                                setBusyId(docItem.id);
                                try {
                                  await onDeleteDocument(docItem.id);
                                  setConfirmDeleteId(null);
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="px-2.5 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-2 text-xs font-medium text-neutral-600 hover:text-neutral-900"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            title="Delete Document"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(docItem.id || null)}
                            className="p-2 text-neutral-500 hover:text-red-600 border border-neutral-200 rounded-lg transition-colors disabled:opacity-40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Tablet & Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-medium text-neutral-500">
                    <th className="py-3 px-6">Number</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Bill To</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-sm">
                  {filteredDocs.map((docItem) => {
                    const isBusy = busyId === docItem.id;
                    const isVoided = docItem.status === 'voided';
                    const isConfirmingDelete = confirmDeleteId === docItem.id;

                    return (
                      <tr key={docItem.id} className="hover:bg-neutral-50/80 transition-colors">
                        <td className="py-3.5 px-6 font-mono text-xs font-medium text-neutral-900 tabular-nums">
                          {docItem.docNumber}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-neutral-600 capitalize">
                          {docItem.docType}
                        </td>
                        <td className="py-3.5 px-4 text-sm font-medium text-neutral-900 max-w-[220px] truncate">
                          {docItem.customerName}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-neutral-500 whitespace-nowrap">
                          {docItem.docDate}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-neutral-900 tabular-nums whitespace-nowrap">
                          {settings.currencySymbol}
                          {formatCurrencyNumber(docItem.totalAmount)}
                        </td>
                        <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                          <span
                            className={`font-medium capitalize ${
                              isVoided
                                ? 'text-red-600'
                                : docItem.status === 'downloaded'
                                  ? 'text-emerald-700'
                                  : 'text-neutral-600'
                            }`}
                          >
                            {docItem.status}
                            {docItem.lastExportFormat !== 'none'
                              ? ` · ${docItem.lastExportFormat.toUpperCase()}`
                              : ''}
                          </span>
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenDocument(docItem)}
                              className="px-2.5 py-1 text-xs font-medium text-neutral-700 hover:text-neutral-900 bg-neutral-100 hover:bg-neutral-200 rounded-md transition-colors whitespace-nowrap"
                            >
                              {isVoided ? 'View' : 'Edit'}
                            </button>
                            <button
                              type="button"
                              title="Download PDF"
                              onClick={() => onQuickExport(docItem, 'pdf')}
                              className="p-1.5 text-neutral-500 hover:text-[#C38C00] transition-colors"
                            >
                              <FileText className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title="Download PNG"
                              onClick={() => onQuickExport(docItem, 'png')}
                              className="p-1.5 text-neutral-500 hover:text-[#C38C00] transition-colors"
                            >
                              <FileImage className="w-4 h-4" />
                            </button>
                            {!isVoided && docItem.id && (
                              <button
                                type="button"
                                title="Void Document"
                                disabled={isBusy}
                                onClick={async () => {
                                  if (!docItem.id) return;
                                  setBusyId(docItem.id);
                                  try {
                                    await onVoidDocument(docItem.id);
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                                className="p-1.5 text-neutral-400 hover:text-amber-600 transition-colors disabled:opacity-40"
                              >
                                <Ban className="w-4 h-4" />
                              </button>
                            )}
                            {docItem.id && (
                              isConfirmingDelete ? (
                                <div className="inline-flex items-center gap-1 ml-1">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={async () => {
                                      if (!docItem.id) return;
                                      setBusyId(docItem.id);
                                      try {
                                        await onDeleteDocument(docItem.id);
                                        setConfirmDeleteId(null);
                                      } finally {
                                        setBusyId(null);
                                      }
                                    }}
                                    className="px-2 py-1 text-[11px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded transition-colors"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-1.5 py-1 text-[11px] font-medium text-neutral-500 hover:text-neutral-900"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  title="Delete Document"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteId(docItem.id || null)}
                                  className="p-1.5 text-neutral-400 hover:text-red-600 transition-colors disabled:opacity-40"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
