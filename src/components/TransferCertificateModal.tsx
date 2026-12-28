import React from 'react';
import { Printer, X } from 'lucide-react';
import type { Language, School, Student, TransferRecord } from '../types';
import { formatShortDate } from '../i18n';
import { BrandMark } from './BrandMark';
import { SchoolBadge } from './SchoolBadge';
import { getStudentOfficialId } from '../utils/officialIds';

interface TransferCertificateModalProps {
  open: boolean;
  onClose: () => void;
  student: Student | null;
  school: School;
  record: TransferRecord | null;
  lang: Language;
}

export const TransferCertificateModal: React.FC<TransferCertificateModalProps> = ({
  open,
  onClose,
  student,
  school,
  record,
  lang,
}) => {
  if (!open || !student || !record) return null;

  const certNo =
    record.certificateNumber ??
    `TR-${school.code}-26-${record.id.replace(/\D/g, '').slice(-4).padStart(4, '0')}`;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-4 animate-fade-in print-modal-backdrop"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-slate-200 print-area keep-light animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white px-7 pt-7 pb-5 border-b-2 border-[#1E3A8A] flex items-start justify-between gap-4">
          <div className="space-y-2.5">
            <BrandMark variant="lockup" theme="light" className="w-9 h-9" />
            <div className="flex items-center gap-2.5">
              <SchoolBadge school={school} size="sm" />
              <div>
                <p className="text-sm font-extrabold text-slate-900">
                  {school.nameAr}
                </p>
                <p className="text-[11px] text-slate-500">
                  {school.nameFr} · {school.wilayaAr}
                </p>
              </div>
            </div>
          </div>

          <div className="text-end space-y-1">
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 no-print mb-1"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
            <p className="text-xs font-extrabold text-[#1E3A8A]">
              شهادة تحويل مدرسي
            </p>
            <p className="text-[11px] font-semibold text-[#0D9488]">
              Certificat de Transfert
            </p>
            <p dir="ltr" className="text-[11px] font-mono text-slate-500 tabular-nums">
              N° {certNo}
            </p>
          </div>
        </div>

        {/* Certificate Body */}
        <div className="p-7 space-y-6 text-slate-800">
          <div className="text-center space-y-1 py-2">
            <h2 className="text-xl font-extrabold text-[#1E3A8A]">
              شهادة تحويل تلميذ / Certificat de Transfert Scolaire
            </h2>
            <p className="text-xs text-slate-500">
              الجمهورية الجزائرية الديمقراطية الشعبية — {school.wilayaAr}
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 space-y-3 text-sm leading-relaxed">
            <p dir="rtl" className="text-slate-800">
              تشهد إدارة <strong>{record.fromSchoolNameAr}</strong> بأن التلميذ(ة){' '}
              <strong>{student.fullNameAr}</strong>{' '}
              <span dir="ltr" className="font-mono text-xs text-[#1E3A8A] inline-block">
                ({getStudentOfficialId(student)})
              </span>{' '}
              (العمر: {student.ageYears} سنوات)،
              المولود / المسجل سابقاً في <strong>{record.fromClassNameAr}</strong>{' '}
              تحت وصاية ولي الأمر <strong>{student.parentNameAr}</strong>، قد تم
              تحويله(ا) بصفة رسمية إلى <strong>{record.toSchoolNameAr}</strong>
              {record.toClassNameAr ? ` (${record.toClassNameAr})` : ''}.
            </p>
            <p dir="ltr" className="text-xs text-slate-600 pt-2 border-t border-slate-200">
              La direction de <strong>{record.fromSchoolNameFr}</strong> atteste que
              l’élève <strong>{student.fullNameFr}</strong>{' '}
              <span className="font-mono text-[#1E3A8A]">({getStudentOfficialId(student)})</span>, inscrit(e) dans le groupe{' '}
              <strong>{record.fromClassNameFr}</strong>, a été officiellement
              transféré(e) vers <strong>{record.toSchoolNameFr}</strong>
              {record.toClassNameFr ? ` (${record.toClassNameFr})` : ''}.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-slate-500">تاريخ التحويل / Date</p>
              <p className="font-extrabold text-slate-900 tabular-nums mt-0.5">
                {formatShortDate(record.date, lang)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 sm:col-span-2">
              <p className="text-slate-500">سبب التحويل / Motif</p>
              <p className="font-extrabold text-slate-900 mt-0.5">
                {record.reasonAr}
                {record.reasonFr && record.reasonFr !== record.reasonAr
                  ? ` — ${record.reasonFr}`
                  : ''}
              </p>
            </div>
          </div>

          {/* Signature block */}
          <div className="pt-4 grid grid-cols-2 gap-6 text-xs text-center">
            <div className="space-y-10">
              <p className="font-bold text-slate-600">توقيع ولي الأمر / Parent</p>
              <div className="border-t border-dashed border-slate-300 pt-1 text-slate-400">
                {student.parentNameAr}
              </div>
            </div>
            <div className="space-y-10">
              <p className="font-bold text-slate-600">
                ختم وتوقيع الإدارة / Cachet & Direction
              </p>
              <div className="border-t border-dashed border-slate-300 pt-1 text-[#1E3A8A] font-bold">
                {school.directorAr}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 h-11 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] inline-flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>
                {lang === 'ar'
                  ? 'طباعة شهادة التحويل (PDF)'
                  : 'Imprimer le certificat (PDF)'}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700"
            >
              {lang === 'ar' ? 'إغلاق' : 'Fermer'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
