import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  BillingDocument,
  BusinessSettings,
  DEFAULT_APEJO_SETTINGS,
  DocumentStatus,
  DocumentType,
  ExportFormat,
  LineItem,
  UserProfile,
} from '../types/billing';
import { amountToWords } from './numberToWords';

function sanitizeString(val: string | undefined | null, maxLen: number): string {
  if (!val) return '';
  return String(val).slice(0, maxLen);
}

function sanitizeDocNumber(val: string): string {
  const cleaned = String(val || '000001')
    .replace(/[^a-zA-Z0-9\-]/g, '')
    .slice(0, 24);
  return cleaned || '000001';
}

function sanitizeLineItems(items: LineItem[]): LineItem[] {
  const bounded = items.slice(0, 20);
  if (bounded.length === 0) {
    return [
      {
        id: 'item-1',
        description: 'Service Item',
        quantity: 1,
        unit: 'unit',
        rate: 0,
      },
    ];
  }
  return bounded.map((item, idx) => ({
    id: sanitizeString(item.id || `item-${idx + 1}`, 64) || `item-${idx + 1}`,
    description: sanitizeString(item.description || 'Service Item', 400) || 'Service Item',
    quantity: Math.min(1000000, Math.max(0.01, Number(item.quantity) || 1)),
    unit: sanitizeString(item.unit ?? '', 32),
    rate: Math.min(100000000000, Math.max(0, Number(item.rate) || 0)),
  }));
}

export async function ensureUserAndSettings(
  uid: string,
  email: string,
  displayName: string
): Promise<{ profile: UserProfile; settings: BusinessSettings }> {
  const userPath = `users/${uid}`;
  const settingsPath = `users/${uid}/settings/business`;

  let profile: UserProfile;
  try {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      const role: 'admin' | 'staff' =
        email.toLowerCase() === 'anuolegend1@gmail.com' ? 'admin' : 'staff';
      const newProfile: UserProfile = {
        uid: sanitizeString(uid, 128),
        email: sanitizeString(email || 'user@apejoexperience.com', 254),
        displayName: sanitizeString(displayName || 'Apéjo User', 120) || 'Apéjo User',
        role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, newProfile);
      profile = { ...newProfile };
    } else {
      profile = userSnap.data() as UserProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  let settings: BusinessSettings;
  try {
    const settingsRef = doc(db, 'users', uid, 'settings', 'business');
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      const newSettings: BusinessSettings = {
        ownerId: sanitizeString(uid, 128),
        ...DEFAULT_APEJO_SETTINGS,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(settingsRef, newSettings);
      settings = { ...newSettings };
    } else {
      settings = settingsSnap.data() as BusinessSettings;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, settingsPath);
  }

  return { profile, settings };
}

export async function updateBusinessSettings(
  uid: string,
  updates: Omit<BusinessSettings, 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<BusinessSettings> {
  const path = `users/${uid}/settings/business`;
  try {
    const settingsRef = doc(db, 'users', uid, 'settings', 'business');
    const payload = {
      businessName: sanitizeString(updates.businessName, 120) || 'Apejo',
      website: sanitizeString(updates.website, 160),
      email: sanitizeString(updates.email, 160),
      phone: sanitizeString(updates.phone, 120),
      accountName: sanitizeString(updates.accountName, 120) || 'SP Fusion',
      accountNumber: sanitizeString(updates.accountNumber, 40) || '1683793818',
      bankName: sanitizeString(updates.bankName, 120) || 'Access Bank Plc',
      currencySymbol: sanitizeString(updates.currencySymbol, 8) || '₦',
      currencyWord: sanitizeString(updates.currencyWord, 40) || 'Naira',
      nextInvoiceNumber: Math.min(9999999, Math.max(1, Math.floor(Number(updates.nextInvoiceNumber) || 1))),
      nextReceiptNumber: Math.min(9999999, Math.max(1, Math.floor(Number(updates.nextReceiptNumber) || 1))),
      updatedAt: serverTimestamp(),
    };
    await updateDoc(settingsRef, payload);
    return {
      ownerId: uid,
      ...payload,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listUserDocuments(uid: string): Promise<BillingDocument[]> {
  const path = 'documents';
  try {
    const q = query(
      collection(db, 'documents'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<BillingDocument, 'id'>),
    }));
  } catch (error) {
    // Fallback without orderBy if composite index is still building
    try {
      const qFallback = query(
        collection(db, 'documents'),
        where('ownerId', '==', uid),
        limit(50)
      );
      const snap = await getDocs(qFallback);
      const docs = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<BillingDocument, 'id'>),
      }));
      return docs.sort((a, b) => {
        const ta = (a.updatedAt as { seconds?: number } | undefined)?.seconds ?? 0;
        const tb = (b.updatedAt as { seconds?: number } | undefined)?.seconds ?? 0;
        return tb - ta;
      });
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.LIST, path);
    }
  }
}

export function generateDocumentId(docType: DocumentType): string {
  const prefix = docType === 'invoice' ? 'inv' : 'rct';
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function saveBillingDocument(
  uid: string,
  draft: BillingDocument,
  settings: BusinessSettings,
  options: {
    incrementCounterIfNew?: boolean;
    exportFormat?: ExportFormat;
    targetStatus?: DocumentStatus;
  } = {}
): Promise<{ savedDoc: BillingDocument; nextSettings: BusinessSettings }> {
  const isNew = !draft.id;
  const docId = draft.id || generateDocumentId(draft.docType);
  const path = `documents/${docId}`;

  const cleanItems = sanitizeLineItems(draft.lineItems);
  const computedTotal = cleanItems.reduce(
    (sum, item) => sum + item.quantity * item.rate,
    0
  );
  const cleanWords = sanitizeString(
    draft.totalInWords || amountToWords(computedTotal, settings.currencyWord),
    320
  );

  const cleanPaymentDetail: BillingDocument['paymentDetail'] = {
    accountName: sanitizeString(draft.paymentDetail.accountName, 120) || settings.accountName,
    accountNumber: sanitizeString(draft.paymentDetail.accountNumber, 40) || settings.accountNumber,
    bankName: sanitizeString(draft.paymentDetail.bankName, 120) || settings.bankName,
  };
  if (draft.paymentDetail.paymentMethod?.trim()) {
    cleanPaymentDetail.paymentMethod = sanitizeString(draft.paymentDetail.paymentMethod.trim(), 60);
  }
  if (draft.paymentDetail.paymentReference?.trim()) {
    cleanPaymentDetail.paymentReference = sanitizeString(draft.paymentDetail.paymentReference.trim(), 80);
  }

  const cleanBillBy = {
    businessName: sanitizeString(draft.billBy.businessName, 120) || settings.businessName,
    website: sanitizeString(draft.billBy.website, 160),
    email: sanitizeString(draft.billBy.email, 160),
    phone: sanitizeString(draft.billBy.phone, 120),
  };

  const nextStatus: DocumentStatus = options.targetStatus || (draft.status === 'voided' ? 'voided' : 'issued');
  const exportFormat: ExportFormat = options.exportFormat || draft.lastExportFormat || 'none';

  const basePayload = {
    ownerId: sanitizeString(uid, 128),
    docType: draft.docType,
    docNumber: sanitizeDocNumber(draft.docNumber),
    docDate: sanitizeString(draft.docDate, 60) || '10th December, 2026',
    docDateIso: sanitizeString(draft.docDateIso, 20) || '2026-12-10',
    customerName: sanitizeString(draft.customerName, 160) || 'Client',
    customerDetails: sanitizeString(draft.customerDetails, 400),
    billBy: cleanBillBy,
    paymentDetail: cleanPaymentDetail,
    lineItems: cleanItems,
    totalAmount: computedTotal,
    totalInWords: cleanWords,
    status: nextStatus,
    notes: sanitizeString(draft.notes, 300),
    lastExportFormat: exportFormat,
  };

  let updatedSettings = { ...settings };

  try {
    const batch = writeBatch(db);
    const docRef = doc(db, 'documents', docId);

    if (isNew) {
      batch.set(docRef, {
        ...basePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (options.incrementCounterIfNew) {
        const settingsRef = doc(db, 'users', uid, 'settings', 'business');
        const digits = basePayload.docNumber.replace(/\D/g, '');
        const savedSeq = digits ? Number.parseInt(digits, 10) : 0;
        if (draft.docType === 'invoice') {
          const nextNum = Math.min(
            9999999,
            Math.max(1, (Number.isFinite(savedSeq) && savedSeq > 0 ? savedSeq : settings.nextInvoiceNumber) + 1)
          );
          batch.update(settingsRef, {
            nextInvoiceNumber: nextNum,
            updatedAt: serverTimestamp(),
          });
          updatedSettings = { ...updatedSettings, nextInvoiceNumber: nextNum };
        } else {
          const nextNum = Math.min(
            9999999,
            Math.max(1, (Number.isFinite(savedSeq) && savedSeq > 0 ? savedSeq : settings.nextReceiptNumber) + 1)
          );
          batch.update(settingsRef, {
            nextReceiptNumber: nextNum,
            updatedAt: serverTimestamp(),
          });
          updatedSettings = { ...updatedSettings, nextReceiptNumber: nextNum };
        }
      }
    } else {
      batch.update(docRef, {
        docNumber: basePayload.docNumber,
        docDate: basePayload.docDate,
        docDateIso: basePayload.docDateIso,
        customerName: basePayload.customerName,
        customerDetails: basePayload.customerDetails,
        billBy: basePayload.billBy,
        paymentDetail: basePayload.paymentDetail,
        lineItems: basePayload.lineItems,
        totalAmount: basePayload.totalAmount,
        totalInWords: basePayload.totalInWords,
        status: basePayload.status,
        notes: basePayload.notes,
        lastExportFormat: basePayload.lastExportFormat,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    return {
      savedDoc: {
        id: docId,
        ...basePayload,
      },
      nextSettings: updatedSettings,
    };
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function recordDocumentExport(
  docId: string,
  format: 'pdf' | 'png'
): Promise<void> {
  const path = `documents/${docId}`;
  try {
    await updateDoc(doc(db, 'documents', docId), {
      status: 'downloaded',
      lastExportFormat: format,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function voidBillingDocument(docId: string): Promise<void> {
  const path = `documents/${docId}`;
  try {
    await updateDoc(doc(db, 'documents', docId), {
      status: 'voided',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBillingDocument(docId: string): Promise<void> {
  const path = `documents/${docId}`;
  try {
    await deleteDoc(doc(db, 'documents', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteBillingDocuments(docIds: string[]): Promise<void> {
  const uniqueIds = Array.from(new Set(docIds.filter(Boolean)));
  if (uniqueIds.length === 0) return;

  const CHUNK_SIZE = 450;
  try {
    for (let i = 0; i < uniqueIds.length; i += CHUNK_SIZE) {
      const chunk = uniqueIds.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const id of chunk) {
        batch.delete(doc(db, 'documents', id));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'documents');
  }
}
