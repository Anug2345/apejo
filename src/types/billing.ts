export type DocumentType = 'invoice' | 'receipt';

export type DocumentStatus = 'draft' | 'issued' | 'downloaded' | 'voided';

export type ExportFormat = 'none' | 'pdf' | 'png';

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  rate: number;
}

export interface BillByInfo {
  businessName: string;
  website: string;
  email: string;
  phone: string;
}

export interface PaymentDetailInfo {
  accountName: string;
  accountNumber: string;
  bankName: string;
  paymentMethod?: string;
  paymentReference?: string;
}

export interface BusinessSettings {
  ownerId: string;
  businessName: string;
  website: string;
  email: string;
  phone: string;
  accountName: string;
  accountNumber: string;
  bankName: string;
  currencySymbol: string;
  currencyWord: string;
  nextInvoiceNumber: number;
  nextReceiptNumber: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BillingDocument {
  id?: string;
  ownerId: string;
  docType: DocumentType;
  docNumber: string;
  docDate: string;
  docDateIso: string;
  customerName: string;
  customerDetails: string;
  billBy: BillByInfo;
  paymentDetail: PaymentDetailInfo;
  lineItems: LineItem[];
  totalAmount: number;
  totalInWords: string;
  status: DocumentStatus;
  notes: string;
  lastExportFormat: ExportFormat;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'staff';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const DEFAULT_APEJO_SETTINGS: Omit<BusinessSettings, 'ownerId'> = {
  businessName: 'Apejo',
  website: 'www.apejoexperience.com',
  email: 'info@apejoexperience.com',
  phone: '+2348034019563 | +447586724175',
  accountName: 'SP Fusion',
  accountNumber: '1683793818',
  bankName: 'Access Bank Plc',
  currencySymbol: '₦',
  currencyWord: 'Naira',
  nextInvoiceNumber: 67,
  nextReceiptNumber: 19,
};
