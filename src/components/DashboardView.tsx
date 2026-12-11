import React from 'react';
import { FilePlus2, FileText, FileImage, Receipt, ArrowRight } from 'lucide-react';
import { BillingDocument, BusinessSettings } from '../types/billing';
import { formatCurrencyNumber, padDocumentNumber } from '../lib/numberToWords';

interface DashboardViewProps {
  documents: BillingDocument[];
  settings: BusinessSettings;
  isLoading: boolean;
  onCreateInvoice: () => void;
  onCreateReceipt: () => void;
  onOpenDocument: (doc: BillingDocument) => void;
  onQuickExport: (doc: BillingDocument, format: 'pdf' | 'png') => void;
  onViewHistory: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  documents,
  settings,
  isLoading,
  onCreateInvoice,
  onCreateReceipt,
  onOpenDocument,
  onQuickExport,
  onViewHistory,
}) => {
  const activeDocs = documents.filter((d) => d.status !== 'voided');
  const invoices = activeDocs.filter((d) => d.docType === 'invoice');
  const receipts = activeDocs.filter((d) => d.docType === 'receipt');
  const totalGeneratedInvoices = documents.filter((d) => d.docType === 'invoice').length;
  const totalGeneratedReceipts = documents.filter((d) => d.docType === 'receipt').length;
  const totalBilled = activeDocs.reduce((sum, d) => sum + (d.totalAmount || 0), 0);

  const nextInv = padDocumentNumber(settings.nextInvoiceNumber);
  const nextRct = padDocumentNumber(settings.nextReceiptNumber);
  const recentDocs = documents.slice(0, 6);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8">
      {/* Primary Create Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-white border border-neutral-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-neutral-500">
                Locked A4 Invoice Master
              </span>
              <span className="text-xs font-mono text-neutral-500 tabular-nums shrink-0">
                Next #{nextInv} · {totalGeneratedInvoices} generated
              </span>
            </div>
            <h2 className="mt-2 text-lg sm:text-xl font-semibold text-neutral-900">
              Create Invoice
            </h2>
            <p className="mt-1.5 text-sm text-neutral-600">
              Issue a client invoice using the saved Apéjo business and bank details, with live A4 preview and PDF/PNG export.
            </p>
          </div>
          <div>
            <button
              type="button"
              data-testid="btn-create-invoice"
              onClick={onCreateInvoice}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#C38C00] hover:bg-[#ad7c00] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <FilePlus2 className="w-4 h-4" />
              New Invoice
            </button>
          </div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-neutral-500">
                Locked A4 Payment Receipt Master
              </span>
              <span className="text-xs font-mono text-neutral-500 tabular-nums shrink-0">
                Next #{nextRct} · {totalGeneratedReceipts} generated
              </span>
            </div>
            <h2 className="mt-2 text-lg sm:text-xl font-semibold text-neutral-900">
              Create Receipt
            </h2>
            <p className="mt-1.5 text-sm text-neutral-600">
              Generate an official Apéjo payment receipt with Paid status, automatic totals in words, and PDF/PNG export.
            </p>
          </div>
          <div>
            <button
              type="button"
              data-testid="btn-create-receipt"
              onClick={onCreateReceipt}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-neutral-900 bg-neutral-100 hover:bg-neutral-200 border border-neutral-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Receipt className="w-4 h-4 text-[#C38C00]" />
              New Receipt
            </button>
          </div>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-neutral-200 border border-neutral-200 rounded-xl overflow-hidden">
        <div className="bg-white p-4 sm:p-5">
          <div className="text-xs text-neutral-500">Total Documents</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-semibold text-neutral-900 font-mono tabular-nums">
            {activeDocs.length}
          </div>
        </div>
        <div className="bg-white p-4 sm:p-5">
          <div className="text-xs text-neutral-500">Invoices Issued</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-semibold text-neutral-900 font-mono tabular-nums">
            {invoices.length}
          </div>
        </div>
        <div className="bg-white p-4 sm:p-5">
          <div className="text-xs text-neutral-500">Receipts Issued</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-semibold text-neutral-900 font-mono tabular-nums">
            {receipts.length}
          </div>
        </div>
        <div className="bg-white p-4 sm:p-5">
          <div className="text-xs text-neutral-500">Total Value ({settings.currencySymbol})</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-semibold text-neutral-900 font-mono tabular-nums truncate">
            {settings.currencySymbol}
            {formatCurrencyNumber(totalBilled)}
          </div>
        </div>
      </div>

      {/* Recent Documents */}
      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-neutral-200 flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-neutral-900">Recent Documents</h3>
          {documents.length > 0 && (
            <button
              type="button"
              onClick={onViewHistory}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#a37500] hover:underline whitespace-nowrap shrink-0"
            >
              View All History
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="p-4 sm:p-6 space-y-3">
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-10 bg-neutral-100 rounded-md animate-pulse" />
            ))}
          </div>
        ) : recentDocs.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-neutral-800">No documents saved yet</p>
            <p className="mt-1 text-xs text-neutral-500">
              Create your first invoice or receipt above. Downloaded documents are automatically recorded here.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card List (< md) */}
            <div className="md:hidden divide-y divide-neutral-100">
              {recentDocs.map((docItem) => (
                <div key={docItem.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-neutral-500">
                        <span className="font-mono font-medium text-neutral-900 tabular-nums">
                          {docItem.docNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{docItem.docType}</span>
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
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenDocument(docItem)}
                      className="flex-1 py-2 text-xs font-medium text-neutral-800 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickExport(docItem, 'pdf')}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-neutral-700 border border-neutral-200 hover:bg-neutral-50 rounded-lg transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#C38C00]" />
                      PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickExport(docItem, 'png')}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-neutral-700 border border-neutral-200 hover:bg-neutral-50 rounded-lg transition-colors"
                    >
                      <FileImage className="w-3.5 h-3.5 text-[#C38C00]" />
                      PNG
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Tablet & Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-medium text-neutral-500">
                    <th className="py-3 px-6">Number</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-sm">
                  {recentDocs.map((docItem) => (
                    <tr key={docItem.id} className="hover:bg-neutral-50/80 transition-colors">
                      <td className="py-3 px-6 font-mono text-xs font-medium text-neutral-900 tabular-nums">
                        {docItem.docNumber}
                      </td>
                      <td className="py-3 px-4 text-xs text-neutral-600 capitalize">
                        {docItem.docType}
                      </td>
                      <td className="py-3 px-4 text-sm font-medium text-neutral-900 max-w-[240px] truncate">
                        {docItem.customerName}
                      </td>
                      <td className="py-3 px-4 text-xs text-neutral-500 whitespace-nowrap">
                        {docItem.docDate}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-neutral-900 tabular-nums whitespace-nowrap">
                        {settings.currencySymbol}
                        {formatCurrencyNumber(docItem.totalAmount)}
                      </td>
                      <td className="py-3 px-6 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenDocument(docItem)}
                            className="px-2.5 py-1 text-xs font-medium text-neutral-700 hover:text-neutral-900 bg-neutral-100 hover:bg-neutral-200 rounded-md transition-colors whitespace-nowrap"
                          >
                            Open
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
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
