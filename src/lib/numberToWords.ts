const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

const SCALES = ['', 'Thousand', 'Million', 'Billion', 'Trillion'];

function convertHundreds(num: number): string {
  const parts: string[] = [];
  const hundreds = Math.floor(num / 100);
  const remainder = num % 100;

  if (hundreds > 0) {
    parts.push(`${ONES[hundreds]} Hundred`);
  }

  if (remainder > 0) {
    if (hundreds > 0) {
      parts.push('and');
    }
    if (remainder < 20) {
      parts.push(ONES[remainder]);
    } else {
      const ten = Math.floor(remainder / 10);
      const one = remainder % 10;
      if (one > 0) {
        parts.push(`${TENS[ten]}-${ONES[one]}`);
      } else {
        parts.push(TENS[ten]);
      }
    }
  }

  return parts.join(' ');
}

export function amountToWords(amount: number, currencyWord = 'Naira'): string {
  if (!Number.isFinite(amount) || amount < 0) {
    return `Zero ${currencyWord} Only.`;
  }

  const rounded = Math.round(amount * 100) / 100;
  const whole = Math.floor(rounded);
  const kobo = Math.round((rounded - whole) * 100);

  if (whole === 0 && kobo === 0) {
    return `Zero ${currencyWord} Only.`;
  }

  const chunks: string[] = [];
  let n = whole;
  let scaleIndex = 0;

  while (n > 0 && scaleIndex < SCALES.length) {
    const chunk = n % 1000;
    if (chunk > 0) {
      const words = convertHundreds(chunk);
      const scale = SCALES[scaleIndex];
      chunks.unshift(scale ? `${words} ${scale}` : words);
    }
    n = Math.floor(n / 1000);
    scaleIndex++;
  }

  // Insert "and" before final sub-100 chunk when higher chunks exist
  let wholeText = chunks.join(', ');
  if (whole === 0) {
    wholeText = 'Zero';
  }

  if (kobo > 0) {
    const koboText = convertHundreds(kobo);
    return `${wholeText} ${currencyWord} and ${koboText} Kobo Only.`;
  }

  return `${wholeText} ${currencyWord} Only.`;
}

export function formatCurrencyNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const hasDecimals = Math.abs(value % 1) > 0.001;
  return new Intl.NumberFormat('en-NG', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(value);
}

export function padDocumentNumber(num: number): string {
  return String(Math.max(1, Math.floor(num))).padStart(6, '0');
}

export function formatOrdinalDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);

  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  if (!year || monthIdx < 0 || monthIdx > 11 || !day) return isoDate;

  const mod100 = day % 100;
  let suffix = 'th';
  if (mod100 < 11 || mod100 > 13) {
    if (day % 10 === 1) suffix = 'st';
    else if (day % 10 === 2) suffix = 'nd';
    else if (day % 10 === 3) suffix = 'rd';
  }

  return `${day}${suffix} ${months[monthIdx]}, ${year}`;
}

export function getExportFilename(docType: 'invoice' | 'receipt', docNumber: string, ext: 'pdf' | 'png'): string {
  const prefix = docType === 'invoice' ? 'INV' : 'RCT';
  const cleanNumber = docNumber.trim().replace(/[^a-zA-Z0-9\-]/g, '') || '000001';
  const normalized = cleanNumber.toUpperCase().startsWith(`${prefix}-`)
    ? cleanNumber.toUpperCase()
    : `${prefix}-${cleanNumber}`;
  return `APEJO_${normalized}.${ext}`;
}

export function computeNextSequence(
  documents: ReadonlyArray<{ docType: 'invoice' | 'receipt'; docNumber: string }>,
  docType: 'invoice' | 'receipt'
): number {
  const ofType = documents.filter((d) => d.docType === docType);
  if (ofType.length === 0) {
    return 1;
  }

  let maxSeq = 0;
  for (const item of ofType) {
    const digits = String(item.docNumber || '').replace(/\D/g, '');
    if (digits) {
      const parsed = Number.parseInt(digits, 10);
      if (Number.isFinite(parsed) && parsed > maxSeq && parsed <= 9999999) {
        maxSeq = parsed;
      }
    }
  }

  return Math.max(ofType.length + 1, maxSeq + 1);
}
