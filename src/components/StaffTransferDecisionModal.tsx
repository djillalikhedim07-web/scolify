import React from 'react';
import { Printer, X } from 'lucide-react';
import type { Language, School, StaffMember, StaffTransferRecord } from '../types';
import { formatShortDate } from '../i18n';
import { BrandMark } from './BrandMark';
import { SchoolBadge } from './SchoolBadge';
import { getStaffOfficialId } from '../utils/officialIds';

interface StaffTransferDecisionModalProps {
  open: boolean;
  onClose: () => void;
  record: StaffTransferRecord | null;
  staffMember: StaffMember | null;
  school: School;
  lang: Language;
}

export const StaffTransferDecisionModal: React.FC<StaffTransferDecisionModalProps> = ({
  open,
  onClose,
  record,
  staffMember,
  school,
  lang,
}) => {
  if (!open || !record) return null;

  const empId = record.employeeIdCode || (staffMember ? getStaffOfficialId(staffMember) : 'EMP-2026-000');
  const fullNameAr = staffMember?.fullNameAr ?? record.staffNameAr;
  const fullNameFr = staffMember?.fullNameFr ?? record.staffNameFr;
  const isInter = record.type === 'inter';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-4 animate-fade-in print-modal-backdrop"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-3xl max-h-[94vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-slate-200 print-area keep-light animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar (hidden on print) */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-6 py-3.5 bg-slate-50 border-b border-slate-200 no-print">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2.5 py-1 rounded-lg bg-[#1E3A8A]/10 text-[#1E3A8A] font-mono text-[11px] font-bold">
              {record.decisionNumber}
            </span>
            <p className="text-xs sm:text-sm font-bold text-slate-800 truncate">
              {lang === 'ar' ? 'مقرر تحويل موظف (A4 رسمي)' : 'Décision de transfert du personnel (A4)'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E] transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'طباعة المقرر (PDF)' : 'Imprimer (PDF)'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Official Algerian A4 Sheet */}
        <div className="p-7 sm:p-10 space-y-6 text-slate-900 bg-white">
          {/* Republic Header */}
          <div className="text-center space-y-0.5 pb-3 border-b border-slate-200">
            <p dir="rtl" className="text-sm sm:text-base font-extrabold text-slate-900">
              الجمهورية الجزائرية الديمقراطية الشعبية
            </p>
            <p dir="ltr" className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              République Algérienne Démocratique et Populaire
            </p>
            <p dir="rtl" className="text-xs font-bold text-[#1E3A8A] pt-0.5">
              إدارة الموارد البشرية — {school.wilayaAr}
            </p>
          </div>

          {/* School & Decision Ref */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <SchoolBadge school={school} size="md" />
              <div>
                <p className="text-sm sm:text-base font-extrabold text-slate-900">
                  {school.nameAr}
                </p>
                <p className="text-[11px] text-slate-500">{school.nameFr}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{school.addressAr}</p>
              </div>
            </div>
            <div className="text-end shrink-0 space-y-1">
              <BrandMark variant="lockup" theme="light" className="w-7 h-7 ms-auto" />
              <p dir="ltr" className="text-[11px] font-mono font-bold text-[#1E3A8A] tabular-nums">
                N° {record.decisionNumber}
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {school.wilayaAr}، {formatShortDate(record.date, lang)}
              </p>
            </div>
          </div>

          {/* Document Title Banner */}
          <div className="rounded-2xl border-2 border-[#1E3A8A] bg-gradient-to-l from-[#1E3A8A]/5 to-[#0D9488]/5 px-5 py-4 text-center space-y-1">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E3A8A]">
              {isInter ? 'مقرر تحويل موظف إلى مؤسسة أخرى' : 'مقرر تحويل وتعيين داخلي لموظف'}
            </h2>
            <p dir="ltr" className="text-xs sm:text-sm font-bold text-[#0D9488] tracking-wide">
              {isInter
                ? 'DÉCISION DE TRANSFERT INTER-ÉTABLISSEMENTS'
                : 'DÉCISION DE MUTATION / AFFECTATION INTERNE'}
            </p>
          </div>

          {/* Employee Identity Box */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-slate-500 font-semibold">الرقم المهني / Matricule</p>
              <p dir="ltr" className="text-sm font-extrabold font-mono text-[#1E3A8A] mt-0.5 text-start">
                {empId}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:col-span-2">
              <p className="text-slate-500 font-semibold">الاسم واللقب / Nom et Prénom</p>
              <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                {fullNameAr} <span className="font-semibold text-slate-500">({fullNameFr})</span>
              </p>
            </div>
          </div>

          {/* Official Decision Body */}
          <div className="rounded-2xl border border-slate-200 p-5 space-y-4 text-sm leading-8">
            <p dir="rtl" className="text-slate-800">
              بناءً على مقتضيات المصلحة الإدارية والتربوية، وبموجب صلاحيات إدارة{' '}
              <strong>{record.fromSchoolNameAr}</strong>، تقرر ما يلي:
            </p>
            <div dir="rtl" className="space-y-2 ps-2 border-s-4 border-[#0D9488]">
              <p className="text-slate-800">
                <strong>المادة الأولى:</strong> يُحوَّل(تُحوَّل) السيد(ة){' '}
                <strong>{fullNameAr}</strong> الحامل(ة) للرقم المهني{' '}
                <span dir="ltr" className="font-mono text-xs font-bold text-[#1E3A8A] inline-block">
                  ({empId})
                </span>
                {staffMember?.nationalId ? (
                  <>
                    {' '}ورقم بطاقة التعريف الوطنية{' '}
                    <span dir="ltr" className="font-mono text-xs font-bold inline-block">
                      {staffMember.nationalId}
                    </span>
                  </>
                ) : null}
                ، الذي(التي) كان(ت) يشغل منصب <strong>{record.fromRoleAr}</strong>
                {record.fromGroupNamesAr ? ` (${record.fromGroupNamesAr})` : ''}، إلى{' '}
                <strong>{record.toSchoolNameAr}</strong>
                {record.toRoleAr ? ` بصفته(ا) ${record.toRoleAr}` : ''}
                {record.toGroupNamesAr ? ` — ${record.toGroupNamesAr}` : ''}.
              </p>
              <p className="text-slate-800">
                <strong>المادة الثانية:</strong> يسري مفعول هذا المقرر ابتداءً من تاريخ{' '}
                <strong className="tabular-nums">{formatShortDate(record.date, 'ar')}</strong>،
                وذلك للأسباب التالية: <strong>{record.reasonAr}</strong>.
              </p>
              <p className="text-slate-800">
                <strong>المادة الثالثة:</strong> تُحفظ نسخة من هذا المقرر في الملف الإداري
                للموظف وتُسلَّم نسخة ثانية للمعني(ة) بالأمر لإثبات الوضعية لدى الجهات المختصة.
              </p>
            </div>

            <p dir="ltr" className="text-xs leading-relaxed text-slate-600 pt-3 border-t border-slate-200">
              Par décision de la direction de <strong>{record.fromSchoolNameFr}</strong>, M./Mme{' '}
              <strong>{fullNameFr}</strong> (Matricule{' '}
              <span className="font-mono text-[#1E3A8A] font-bold">{empId}</span>), précédemment{' '}
              <strong>{record.fromRoleFr}</strong>
              {record.fromGroupNamesFr ? ` (${record.fromGroupNamesFr})` : ''}, est officiellement
              transféré(e) vers <strong>{record.toSchoolNameFr}</strong>
              {record.toRoleFr ? ` en qualité de ${record.toRoleFr}` : ''}
              {record.toGroupNamesFr ? ` — ${record.toGroupNamesFr}` : ''}, à compter du{' '}
              <strong>{formatShortDate(record.date, 'fr')}</strong>. Motif :{' '}
              <strong>{record.reasonFr}</strong>.
            </p>
          </div>

          {/* Transfer Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 p-3.5 space-y-1">
              <p className="text-[11px] font-bold text-slate-500">
                الوضعية السابقة / Situation d’origine
              </p>
              <p className="font-extrabold text-slate-900">{record.fromSchoolNameAr}</p>
              <p className="text-slate-600">
                {record.fromRoleAr}
                {record.fromGroupNamesAr ? ` · ${record.fromGroupNamesAr}` : ''}
              </p>
            </div>
            <div className="rounded-xl border border-[#0D9488]/40 bg-[#F0FDFA] p-3.5 space-y-1">
              <p className="text-[11px] font-bold text-[#0F766E]">
                الوجهة الجديدة / Nouvelle affectation
              </p>
              <p className="font-extrabold text-[#1E3A8A]">{record.toSchoolNameAr}</p>
              <p className="text-[#0F766E] font-semibold">
                {record.toRoleAr ?? record.fromRoleAr}
                {record.toGroupNamesAr ? ` · ${record.toGroupNamesAr}` : ''}
              </p>
            </div>
          </div>

          {/* Signatures & Stamp */}
          <div className="pt-4 grid grid-cols-2 gap-8 text-xs text-center">
            <div className="space-y-12">
              <p className="font-bold text-slate-700">
                توقيع المعني(ة) بالأمر / Signature de l’intéressé(e)
              </p>
              <div className="border-t border-dashed border-slate-300 pt-1.5 text-slate-500 font-semibold">
                {fullNameAr}
              </div>
            </div>
            <div className="space-y-3 flex flex-col items-center">
              <p className="font-bold text-[#1E3A8A]">
                ختم وتوقيع المدير(ة) / Cachet & Direction
              </p>
              <div className="w-20 h-20 rounded-full border-2 border-dashed border-[#1E3A8A]/50 flex flex-col items-center justify-center text-[9px] font-bold text-[#1E3A8A]/70 leading-tight -rotate-6">
                <span>{school.shortNameAr}</span>
                <span className="font-mono">{school.code}</span>
                <span>{school.wilayaAr}</span>
              </div>
              <div className="w-full border-t border-dashed border-slate-300 pt-1.5 text-[#1E3A8A] font-extrabold">
                {school.directorAr}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
