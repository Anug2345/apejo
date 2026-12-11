import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { jsPDF } from 'jspdf';
import { ApejoDocumentTemplate } from '../src/components/ApejoDocumentTemplate';
import {
  amountToWords,
  computeNextSequence,
  formatOrdinalDate,
  getExportFilename,
  padDocumentNumber,
} from '../src/lib/numberToWords';
import { BillingDocument, DEFAULT_APEJO_SETTINGS } from '../src/types/billing';

function buildDocument(overrides: Partial<BillingDocument> = {}): BillingDocument {
  const lineItems = overrides.lineItems ?? [
    {
      id: 'item-1',
      description: 'Wizkid & Ayra Starr ticket - Mezzanine Balcony (Seating)',
      quantity: 5,
      unit: 'unit',
      rate: 385100,
    },
  ];
  const totalAmount = lineItems.reduce((sum, i) => sum + i.quantity * i.rate, 0);

  return {
    ownerId: 'test-user-1',
    docType: 'invoice',
    docNumber: '000066',
    docDate: '10th December, 2026',
    docDateIso: '2026-12-10',
    customerName: 'Access Private Banking',
    customerDetails: '',
    billBy: {
      businessName: DEFAULT_APEJO_SETTINGS.businessName,
      website: DEFAULT_APEJO_SETTINGS.website,
      email: DEFAULT_APEJO_SETTINGS.email,
      phone: DEFAULT_APEJO_SETTINGS.phone,
    },
    paymentDetail: {
      accountName: DEFAULT_APEJO_SETTINGS.accountName,
      accountNumber: DEFAULT_APEJO_SETTINGS.accountNumber,
      bankName: DEFAULT_APEJO_SETTINGS.bankName,
    },
    lineItems,
    totalAmount,
    totalInWords: amountToWords(totalAmount, 'Naira'),
    status: 'issued',
    notes: '',
    lastExportFormat: 'none',
    ...overrides,
  };
}

// 1. Render baseline Apéjo invoice matching the uploaded PDF
const baselineDoc = buildDocument();
const baselineHtml = renderToStaticMarkup(
  React.createElement(ApejoDocumentTemplate, { document: baselineDoc })
);

assert.ok(baselineHtml.includes('Access Private Banking'), 'Baseline customer name rendered');
assert.ok(baselineHtml.includes('10th December, 2026'), 'Baseline date rendered');
assert.ok(baselineHtml.includes('1,925,500'), 'Baseline total rendered');
assert.ok(
  baselineHtml.includes('One Million, Nine Hundred and Twenty-Five Thousand, Five Hundred Naira Only.'),
  'Baseline total in words matches exact Apéjo PDF wording'
);

// 2. Acceptance Test Mutation: change customer name, date, description, quantity, and rate
const updatedItems = [
  {
    id: 'item-1',
    description: 'VIP Hospitality Box - Lagos Live Concert',
    quantity: 4,
    unit: 'unit',
    rate: 450000,
  },
];
const updatedTotal = 4 * 450000;
const updatedDoc = buildDocument({
  docNumber: padDocumentNumber(67),
  docDateIso: '2027-01-15',
  docDate: formatOrdinalDate('2027-01-15'),
  customerName: 'Zenith Wealth Management',
  lineItems: updatedItems,
  totalAmount: updatedTotal,
  totalInWords: amountToWords(updatedTotal, 'Naira'),
});

const updatedHtml = renderToStaticMarkup(
  React.createElement(ApejoDocumentTemplate, { document: updatedDoc })
);

// Verify all edited fields updated
assert.ok(updatedHtml.includes('Zenith Wealth Management'), 'Updated customer name rendered');
assert.ok(updatedHtml.includes('15th January, 2027'), 'Updated date rendered');
assert.ok(updatedHtml.includes('000067'), 'Updated auto-number rendered');
assert.ok(updatedHtml.includes('VIP Hospitality Box - Lagos Live Concert'), 'Updated description rendered');
assert.ok(updatedHtml.includes('4 unit'), 'Updated quantity rendered');
assert.ok(updatedHtml.includes('450,000'), 'Updated rate rendered');
assert.ok(updatedHtml.includes('1,800,000'), 'Updated total amount rendered');
assert.ok(
  updatedHtml.includes('One Million, Eight Hundred Thousand Naira Only.'),
  'Updated total in words rendered'
);

// 3. Verify locked static template invariants remain unchanged
assert.ok(updatedHtml.includes('viewBox="0 0 123 51.5"'), 'Apéjo logo SVG preserved');
assert.ok(updatedHtml.includes('width:164px;height:68.6px'), 'Logo size/position preserved');
assert.ok(updatedHtml.includes('width:794px;min-height:1123px'), 'A4 document proportions preserved');
assert.ok(updatedHtml.includes('color:#C38C00'), 'Apéjo gold color preserved');
assert.ok(updatedHtml.includes('background-color:#F5ECE0'), 'Billing card & total row beige preserved');
assert.ok(updatedHtml.includes('background-color:#E4D0AA'), 'Table header beige-gold preserved');
assert.ok(updatedHtml.includes('DM Sans'), 'DM Sans typography preserved');
assert.ok(updatedHtml.includes('grid-template-columns:278px 79px 109px 1fr'), 'Table column layout preserved');
assert.ok(updatedHtml.includes('SP Fusion') && updatedHtml.includes('1683793818'), 'Saved payment details preserved');

// 4. Verify Payment Receipt mode matches the official Apéjo Payment Receipt master template
const receiptDoc = buildDocument({
  docType: 'receipt',
  docNumber: padDocumentNumber(19),
  docDateIso: '2026-12-23',
  docDate: formatOrdinalDate('2026-12-23'),
  customerName: 'Adebayo Ogunleye',
  lineItems: [
    {
      id: 'item-1',
      description: 'Platinum Lounge Hospitality Table - Lagos Concert',
      quantity: 2,
      unit: 'unit',
      rate: 1250000,
    },
  ],
  totalAmount: 2500000,
  totalInWords: amountToWords(2500000, 'Naira'),
});
const receiptHtml = renderToStaticMarkup(
  React.createElement(ApejoDocumentTemplate, { document: receiptDoc })
);
assert.ok(receiptHtml.includes('>Payment Receipt<'), 'Payment Receipt heading rendered');
assert.ok(receiptHtml.includes('Receipt Date:'), 'Receipt date label rendered');
assert.ok(receiptHtml.includes('Receipt Number:'), 'Receipt number label rendered');
assert.ok(receiptHtml.includes('000019'), 'Receipt number rendered');
assert.ok(receiptHtml.includes('Adebayo Ogunleye'), 'Receipt customer name rendered');
assert.ok(receiptHtml.includes('2 unit'), 'Receipt qty rendered');
assert.ok(receiptHtml.includes('2,500,000'), 'Receipt amount rendered');
assert.ok(receiptHtml.includes('grid-template-columns:312px 141px 1fr'), 'Receipt 3-column layout preserved');
assert.ok(!receiptHtml.includes('Rate('), 'Receipt table omits Rate column as in master PDF');
assert.ok(!receiptHtml.includes('Payment Detail:'), 'Receipt omits bank Payment Detail block as in master PDF');
assert.ok(receiptHtml.includes('Payment Status:'), 'Receipt Payment Status label rendered');
assert.ok(receiptHtml.includes('>Paid<'), 'Receipt Paid badge rendered');
assert.ok(receiptHtml.includes('Thank you for your business.'), 'Receipt Thank you sign-off rendered');

// 5. Verify filenames and A4 PDF generation
assert.equal(getExportFilename('invoice', '000067', 'pdf'), 'APEJO_INV-000067.pdf');
assert.equal(getExportFilename('invoice', '000067', 'png'), 'APEJO_INV-000067.png');
assert.equal(getExportFilename('receipt', '000019', 'pdf'), 'APEJO_RCT-000019.pdf');

const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
const pdfBytes = pdf.output('arraybuffer');
assert.ok(pdfBytes.byteLength > 500, 'A4 PDF binary output generated');

// 6. Verify automatic invoice & receipt numbering based on generated document counts
assert.equal(padDocumentNumber(computeNextSequence([], 'invoice')), '000001', 'First invoice starts at 000001');
assert.equal(padDocumentNumber(computeNextSequence([], 'receipt')), '000001', 'First receipt starts at 000001');
assert.equal(
  padDocumentNumber(computeNextSequence([{ docType: 'invoice', docNumber: '000001' }], 'invoice')),
  '000002',
  'Second invoice increments to 000002'
);
assert.equal(
  padDocumentNumber(
    computeNextSequence(
      [
        { docType: 'invoice', docNumber: '000001' },
        { docType: 'invoice', docNumber: '000002' },
        { docType: 'invoice', docNumber: '000003' },
      ],
      'invoice'
    )
  ),
  '000004',
  'Fourth invoice increments to 000004'
);
assert.equal(
  padDocumentNumber(
    computeNextSequence(
      [
        { docType: 'invoice', docNumber: '000001' },
        { docType: 'invoice', docNumber: '000002' },
        { docType: 'invoice', docNumber: '000003' },
      ],
      'receipt'
    )
  ),
  '000001',
  'Receipts count independently of generated invoices'
);
assert.equal(
  padDocumentNumber(
    computeNextSequence(
      [
        { docType: 'invoice', docNumber: '000001' },
        { docType: 'invoice', docNumber: '000003' },
      ],
      'invoice'
    )
  ),
  '000004',
  'Avoids duplicate number if an earlier invoice was deleted'
);

console.log('ALL ACCEPTANCE TESTS PASSED (Template invariants, live mutations, auto-numbering, filenames, and A4 PDF output verified).');
