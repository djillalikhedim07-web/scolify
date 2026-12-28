import React from 'react';
import { CheckCircle2, Printer, X } from 'lucide-react';
import type { ClassGroup, Language, School, Student } from '../types';
import { formatDZD, formatShortDate, TRANSLATIONS } from '../i18n';
import { BrandMark } from './BrandMark';
import { SchoolBadge } from './SchoolBadge';
import { QRCodeMark } from './QRCodeMark';

interface ReceiptModalProps {
  open: boolean;
  onClose: () => void;
  student: Student | null;
  classGroup?: ClassGroup;
  school?: School;
  lang: Language;
  monthLabel?: string;
  amountOverride?: number;
  invoiceNumber?: string;
  paidDate?: string;
  paidOnline?: boolean;
  transactionRef?: string;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  open,
  onClose,
  student,
  classGroup,
  school,
  lang,
  monthLabel,
  amountOverride,
  invoiceNumber,
  paidDate,
  paidOnline,
  transactionRef,
}) => {
  if (!open || !student) return null;

  const t = TRANSLATIONS[lang].admin.receipt;
  const amount = amountOverride ?? student.monthlyFee;
  const receiptNo = invoiceNumber ?? `SCL-2026-12${student.id.replace(/\D/g, '').padStart(2, '0')}`;
  const effectiveDate = paidDate ?? student.lastPaymentDate;
  const schoolName = school
    ? lang === 'ar'
      ? school.nameAr
      : school.nameFr
    : TRANSLATIONS[lang].schoolName;
  const schoolAddress = school
    ? lang === 'ar'
      ? school.addressAr
      : school.addressFr
    : '';
  const schoolPhone = school?.phone ?? '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4 animate-fade-in print-modal-backdrop"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-3xl bg-white shadow-2xl overflow-hidden print-area keep-light animate-slide-up border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Printable Official Header (transparent logo, ideal for color & B&W print) */}
        <div className="bg-white px-6 pt-6 pb-4 border-b-2 border-[#1E3A8A] flex items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <BrandMark variant="lockup" theme="light" className="w-10 h-10" />
            <div className="flex items-center gap-2">
              {school && <SchoolBadge school={school} size="sm" />}
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-slate-900 font-bold truncate">
                  {schoolName}
                </p>
                {schoolAddress && (
                  <p className="text-[11px] text-slate-500 truncate">{schoolAddress}</p>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3 shrink-0">
            <div className="text-end">
              <p className="text-[11px] font-medium text-slate-500">{t.receiptNo}</p>
              <p dir="ltr" className="text-sm font-extrabold text-[#1E3A8A] tabular-nums">
                {receiptNo}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 -m-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors no-print"
              aria-label={TRANSLATIONS[lang].close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Receipt Body */}
        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between gap-4 border-b border-dashed border-slate-200 pb-4">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">{t.title}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{t.subtitle}</p>
            </div>
            <span className="text-[11px] font-bold text-slate-500 shrink-0">
              {TRANSLATIONS[lang].academicYear}
            </span>
          </div>

          {/* Bilingual Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
              <p className="text-[11px] font-medium text-slate-500">{t.student}</p>
              <p className="font-bold text-slate-900 mt-0.5">
                {student.fullNameAr}
              </p>
              <p dir="ltr" className="text-xs text-slate-500 text-start">{student.fullNameFr}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
              <p className="text-[11px] font-medium text-slate-500">{t.parent}</p>
              <p className="font-bold text-slate-900 mt-0.5">
                {student.parentNameAr}
              </p>
              <p dir="ltr" className="text-xs text-slate-500 tabular-nums text-start">
                {student.parentPhone}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
              <p className="text-[11px] font-medium text-slate-500">{t.group}</p>
              <p className="font-bold text-slate-900 mt-0.5">
                {classGroup ? (lang === 'ar' ? classGroup.nameAr : classGroup.nameFr) : '—'}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
              <p className="text-[11px] font-medium text-slate-500">{t.date}</p>
              <p className="font-bold text-slate-900 mt-0.5 tabular-nums">
                {formatShortDate(effectiveDate, lang)}
              </p>
            </div>
          </div>

          {/* Month & Total Amount Highlight */}
          <div className="rounded-2xl bg-[#F0FDFA] border border-[#0D9488]/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-600">{t.month}</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">
                {monthLabel ?? t.currentMonthLabel}
              </p>
            </div>
            <div className="sm:text-end">
              <p className="text-xs font-medium text-[#0F766E]">{t.amount}</p>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#1E3A8A] tabular-nums leading-tight">
                {formatDZD(amount, lang)}
              </p>
            </div>
          </div>

          {/* QR Verification & Stamp */}
          <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-3">
              <QRCodeMark seed={`${receiptNo}-${student.id}-${amount}`} size={72} />
              <div className="space-y-1">
                <p className="text-[11px] font-semibold text-slate-500">{t.verifyCode}</p>
                <p dir="ltr" className="text-xs font-mono font-bold text-slate-700 text-start">
                  {transactionRef || `DZ-${receiptNo.slice(-4)}-${student.id.toUpperCase()}`}
                </p>
                {paidOnline && (
                  <p className="text-[10px] font-extrabold text-emerald-700">
                    {lang === 'ar'
                      ? '✓ مدفوع إلكترونياً (CIB / الذهبية)'
                      : lang === 'en'
                      ? '✓ Paid Online (CIB / Edahabia)'
                      : '✓ Payé en ligne (CIB / Edahabia)'}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-xl border-2 border-dashed border-[#0D9488]/50 bg-[#0D9488]/[0.06] px-3.5 py-2 text-center rotate-[-2deg]">
              <div className="flex items-center justify-center gap-1 text-[#0F766E] text-xs font-extrabold">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{t.stampText}</span>
              </div>
              <p className="text-[10px] font-bold text-[#0F766E]/80 tracking-wider mt-0.5">
                {t.stampSub}
              </p>
            </div>
          </div>

          <p className="text-[11px] text-center text-slate-400 pt-1">
            {schoolName}
            {schoolPhone ? (
              <>
                {' · '}
                <span dir="ltr" className="tabular-nums">{schoolPhone}</span>
              </>
            ) : null}
            {' · '}
            {t.poweredBy}
          </p>

          {/* Actions */}
          <div className="flex items-center gap-2.5 pt-1 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 h-11 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] transition-colors shadow-sm flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>{t.printBtn}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              {TRANSLATIONS[lang].close}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
