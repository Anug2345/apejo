import React from 'react';
import { BillingDocument } from '../types/billing';
import { formatCurrencyNumber } from '../lib/numberToWords';
import { ApejoLogoSvg } from './ApejoLogoSvg';

interface ApejoDocumentTemplateProps {
  document: BillingDocument;
  currencySymbol?: string;
  id?: string;
}

/**
 * LOCKED MASTER TEMPLATE — Exact recreation of the Apéjo A4 PDF document.
 * Layout, logo placement, gold/beige palette, typography, card geometry,
 * table column widths, dividers, and spacing are fixed and immutable.
 */
export const ApejoDocumentTemplate = React.forwardRef<HTMLDivElement, ApejoDocumentTemplateProps>(
  ({ document: docData, currencySymbol = '₦', id }, ref) => {
    const isReceipt = docData.docType === 'receipt';
    const headingTitle = isReceipt ? 'Payment Receipt' : 'Invoice';
    const dateLabel = isReceipt ? 'Receipt Date:' : 'Invoice Date:';
    const numberLabel = isReceipt ? 'Receipt Number:' : 'Invoice Number:';
    const isCompactRows = docData.lineItems.length > 3;
    const tableGridColumns = isReceipt ? '312px 141px 1fr' : '278px 79px 109px 1fr';

    return (
      <div
        ref={ref}
        id={id}
        data-testid="apejo-master-template"
        className="apejo-doc-surface select-none"
        style={{
          width: '794px',
          minHeight: '1123px',
          backgroundColor: '#FFFFFF',
          color: '#000000',
          fontFamily: "'DM Sans', sans-serif",
          paddingTop: '130px',
          paddingLeft: '64px',
          paddingRight: '64px',
          paddingBottom: '72px',
          boxSizing: 'border-box',
          position: 'relative',
        }}
      >
        {/* 1. Fixed Apéjo Logo */}
        <div
          data-testid="template-logo"
          style={{
            marginLeft: '2px',
            width: '164px',
            height: '68.6px',
          }}
        >
          <ApejoLogoSvg style={{ width: '164px', height: '68.6px', display: 'block' }} />
        </div>

        {/* 2. Fixed Document Heading ("Invoice" or "Payment Receipt") */}
        <h1
          data-testid="template-heading"
          style={{
            marginTop: '78px',
            marginBottom: '0px',
            fontSize: '34.6px',
            lineHeight: '1.15',
            fontWeight: 700,
            color: '#C38C00',
            letterSpacing: '-0.015em',
          }}
        >
          {headingTitle}
        </h1>

        {/* 3. Document Date & Number Metadata */}
        <div
          style={{
            marginTop: '18px',
            fontSize: '12px',
            lineHeight: '20.5px',
            color: '#000000',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span style={{ width: '114px', flexShrink: 0 }}>{dateLabel}</span>
            <span data-testid="template-doc-date">{docData.docDate}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span style={{ width: '114px', flexShrink: 0 }}>{numberLabel}</span>
            <span data-testid="template-doc-number" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {docData.docNumber}
            </span>
          </div>
        </div>

        {/* 4. Fixed Dual Billing Cards ("Bill By:" & "Bill To:") */}
        <div
          style={{
            marginTop: '36px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '16.5px',
          }}
        >
          {/* Bill By Card */}
          <div
            style={{
              backgroundColor: '#F5ECE0',
              borderRadius: '12.6px',
              minHeight: '151px',
              padding: '23px 28px 20px 35px',
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                fontSize: '13.3px',
                lineHeight: '1.3',
                fontWeight: 400,
                color: '#C38C00',
                marginBottom: '10px',
              }}
            >
              Bill By:
            </div>
            <div
              data-testid="template-bill-by-name"
              style={{
                fontSize: '13.3px',
                lineHeight: '1.35',
                fontWeight: 700,
                color: '#1A1A1A',
                marginBottom: '10px',
              }}
            >
              {docData.billBy.businessName}
            </div>
            <div
              style={{
                fontSize: '12px',
                lineHeight: '1.65',
                color: '#000000',
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
              }}
            >
              {docData.billBy.website && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <circle cx="8" cy="8" r="7.5" fill="#1A1A1A" />
                    <ellipse cx="8" cy="8" rx="3.2" ry="7" stroke="#F5ECE0" strokeWidth="1" />
                    <line x1="1" y1="8" x2="15" y2="8" stroke="#F5ECE0" strokeWidth="1" />
                    <line x1="2.2" y1="5" x2="13.8" y2="5" stroke="#F5ECE0" strokeWidth="0.9" />
                    <line x1="2.2" y1="11" x2="13.8" y2="11" stroke="#F5ECE0" strokeWidth="0.9" />
                  </svg>
                  <span>{docData.billBy.website}</span>
                </div>
              )}
              {docData.billBy.email && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <circle cx="8" cy="8" r="7.5" fill="#1A1A1A" />
                    <rect x="3.5" y="5" width="9" height="6" rx="0.8" stroke="#F5ECE0" strokeWidth="1" />
                    <path d="M3.8 5.4L8 8.6L12.2 5.4" stroke="#F5ECE0" strokeWidth="1" />
                  </svg>
                  <span>{docData.billBy.email}</span>
                </div>
              )}
              {docData.billBy.phone && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <circle cx="8" cy="8" r="7.5" fill="#1A1A1A" />
                    <path
                      d="M5.6 4.4C5.3 4.4 4.8 4.8 4.8 5.5C4.8 7.6 6.4 11.2 10.5 11.2C11.2 11.2 11.6 10.7 11.6 10.4L11.6 9.3C11.6 9 11.3 8.8 11 8.8L9.8 8.8C9.5 8.8 9.3 9 9.1 9.2L8.7 9.6C7.6 9.1 6.9 8.4 6.4 7.3L6.8 6.9C7 6.7 7.2 6.5 7.2 6.2L7.2 5C7.2 4.7 7 4.4 6.7 4.4Z"
                      fill="#F5ECE0"
                    />
                  </svg>
                  <span>{docData.billBy.phone}</span>
                </div>
              )}
            </div>
          </div>

          {/* Bill To Card */}
          <div
            style={{
              backgroundColor: '#F5ECE0',
              borderRadius: '12.6px',
              minHeight: '151px',
              padding: '23px 28px 20px 35px',
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                fontSize: '13.3px',
                lineHeight: '1.3',
                fontWeight: 400,
                color: '#C38C00',
                marginBottom: '10px',
              }}
            >
              Bill To:
            </div>
            <div
              data-testid="template-customer-name"
              style={{
                fontSize: '13.3px',
                lineHeight: '1.35',
                fontWeight: 700,
                color: '#1A1A1A',
                wordBreak: 'break-word',
              }}
            >
              {docData.customerName || 'Client Name'}
            </div>
            {docData.customerDetails && (
              <div
                data-testid="template-customer-details"
                style={{
                  marginTop: '8px',
                  fontSize: '12px',
                  lineHeight: '1.5',
                  color: '#1A1A1A',
                  whiteSpace: 'pre-line',
                  wordBreak: 'break-word',
                }}
              >
                {docData.customerDetails}
              </div>
            )}
          </div>
        </div>

        {/* 5. Fixed Master Line-Items Table (4 columns for Invoice, 3 columns for Payment Receipt) */}
        <div
          data-testid="template-table"
          style={{
            marginTop: '43px',
            borderRadius: '18.3px',
            border: '1px solid #F5ECE0',
            overflow: 'hidden',
            backgroundColor: '#FFFFFF',
          }}
        >
          {/* Table Header */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: tableGridColumns,
              backgroundColor: '#E4D0AA',
              minHeight: '46px',
              alignItems: 'center',
              color: '#C38C00',
              fontSize: '16px',
              fontWeight: 500,
            }}
          >
            <div
              style={{
                paddingLeft: '68px',
                paddingRight: '12px',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                borderRight: '1px solid #F5ECE0',
              }}
            >
              Service Description
            </div>
            <div
              style={{
                paddingLeft: isReceipt ? '51px' : '15px',
                paddingRight: '8px',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                borderRight: '1px solid #F5ECE0',
              }}
            >
              Qty
            </div>
            {!isReceipt && (
              <div
                style={{
                  paddingLeft: '16px',
                  paddingRight: '8px',
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  borderRight: '1px solid #F5ECE0',
                }}
              >
                Rate({currencySymbol})
              </div>
            )}
            <div
              style={{
                paddingLeft: isReceipt ? '64px' : '51px',
                paddingRight: '16px',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              Amount({currencySymbol})
            </div>
          </div>

          {/* Line Item Rows */}
          {docData.lineItems.map((item, idx) => {
            const lineTotal = item.quantity * item.rate;
            const qtyDisplay = item.unit.trim()
              ? `${item.quantity} ${item.unit.trim()}`
              : `${item.quantity}`;
            const rowPadY = isCompactRows ? '14px' : '22px';

            return (
              <div
                key={item.id || idx}
                data-testid={`template-row-${idx}`}
                style={{
                  display: 'grid',
                  gridTemplateColumns: tableGridColumns,
                  fontSize: '12px',
                  lineHeight: '19px',
                  color: '#000000',
                  borderTop: idx > 0 ? '1px solid #F5ECE0' : 'none',
                  backgroundColor: '#FFFFFF',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    paddingTop: rowPadY,
                    paddingBottom: rowPadY,
                    paddingLeft: '13px',
                    paddingRight: '14px',
                    borderRight: '1px solid #F5ECE0',
                  }}
                >
                  <span style={{ width: '55px', flexShrink: 0 }}>{idx + 1}.</span>
                  <span style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', flex: 1 }}>
                    {item.description}
                  </span>
                </div>
                <div
                  style={{
                    paddingTop: rowPadY,
                    paddingBottom: rowPadY,
                    paddingLeft: isReceipt ? '51px' : '15px',
                    paddingRight: '8px',
                    borderRight: '1px solid #F5ECE0',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {qtyDisplay}
                </div>
                {!isReceipt && (
                  <div
                    style={{
                      paddingTop: rowPadY,
                      paddingBottom: rowPadY,
                      paddingLeft: '16px',
                      paddingRight: '8px',
                      borderRight: '1px solid #F5ECE0',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {formatCurrencyNumber(item.rate)}
                  </div>
                )}
                <div
                  style={{
                    paddingTop: rowPadY,
                    paddingBottom: rowPadY,
                    paddingLeft: isReceipt ? '64px' : '51px',
                    paddingRight: '16px',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formatCurrencyNumber(lineTotal)}
                </div>
              </div>
            );
          })}

          {/* Total Row */}
          <div
            data-testid="template-total-row"
            style={{
              display: 'grid',
              gridTemplateColumns: tableGridColumns,
              backgroundColor: '#F5ECE0',
              minHeight: '34px',
              alignItems: 'center',
              fontSize: '12px',
              fontWeight: 700,
              color: '#000000',
            }}
          >
            <div
              style={{
                paddingLeft: '68px',
                paddingRight: '12px',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                borderRight: '1px solid #F5ECE0',
              }}
            >
              Total
            </div>
            <div
              style={{
                height: '100%',
                borderRight: '1px solid #F5ECE0',
              }}
            />
            {!isReceipt && (
              <div
                style={{
                  height: '100%',
                  borderRight: '1px solid #F5ECE0',
                }}
              />
            )}
            <div
              data-testid="template-total-amount"
              style={{
                paddingLeft: isReceipt ? '64px' : '51px',
                paddingRight: '16px',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {formatCurrencyNumber(docData.totalAmount)}
            </div>
          </div>
        </div>

        {/* 6. Total in Words */}
        <div
          data-testid="template-total-words"
          style={{
            marginTop: '29px',
            fontSize: '12px',
            lineHeight: '1.5',
            color: '#000000',
          }}
        >
          <span style={{ fontWeight: 700 }}>Total (in words):</span> {docData.totalInWords}
        </div>

        {/* 7. Bottom Section: Payment Status + Sign-off on Receipt OR Bank Payment Details on Invoice */}
        {isReceipt ? (
          <div
            data-testid="template-receipt-footer"
            style={{
              marginTop: '48px',
              fontSize: '12px',
              color: '#000000',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span
                style={{
                  width: '116px',
                  flexShrink: 0,
                  fontWeight: 700,
                  color: '#373435',
                }}
              >
                Payment Status:
              </span>
              <span
                data-testid="template-payment-status-badge"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: '50px',
                  height: '16px',
                  padding: '0 12px',
                  borderRadius: '9999px',
                  backgroundColor: 'rgba(51, 204, 102, 0.3)',
                  color: '#33CC66',
                  fontSize: '12px',
                  fontWeight: 700,
                  lineHeight: 1,
                }}
              >
                Paid
              </span>
            </div>

            {docData.notes && (
              <div style={{ marginTop: '18px', color: '#373435', lineHeight: '1.5' }}>
                <span style={{ fontWeight: 700 }}>Note:</span> {docData.notes}
              </div>
            )}

            <div
              data-testid="template-receipt-thank-you"
              style={{
                marginTop: docData.notes ? '44px' : '74px',
                fontSize: '12px',
                fontWeight: 700,
                color: '#000000',
              }}
            >
              Thank you for your business.
            </div>
          </div>
        ) : (
          <div
            style={{
              marginTop: '72px',
              fontSize: '12px',
              lineHeight: '17.6px',
              color: '#000000',
            }}
          >
            <div
              style={{
                fontWeight: 700,
                color: '#373435',
                marginBottom: '12px',
              }}
            >
              Payment Detail:
            </div>
            <div>
              <span style={{ fontWeight: 700 }}>Account Name:</span> {docData.paymentDetail.accountName}
            </div>
            <div>
              <span style={{ fontWeight: 700 }}>Account Number:</span> {docData.paymentDetail.accountNumber}
            </div>
            <div>
              <span style={{ fontWeight: 700 }}>Bank Name:</span> {docData.paymentDetail.bankName}
            </div>
            {docData.notes && (
              <div style={{ marginTop: '14px', color: '#373435' }}>
                <span style={{ fontWeight: 700 }}>Note:</span> {docData.notes}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }
);

ApejoDocumentTemplate.displayName = 'ApejoDocumentTemplate';
