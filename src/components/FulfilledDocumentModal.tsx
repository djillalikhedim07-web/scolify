import React from 'react';
import { Printer, X } from 'lucide-react';
import type {
  ClassGroup,
  DocumentRequest,
  Language,
  School,
  StaffMember,
  Student,
} from '../types';
import { formatDZD, formatShortDate } from '../i18n';
import { BrandMark } from './BrandMark';
import { SchoolBadge } from './SchoolBadge';
import { getStaffOfficialId, getStudentOfficialId } from '../utils/officialIds';

interface FulfilledDocumentModalProps {
  request: DocumentRequest | null;
  school: School;
  staffMember?: StaffMember;
  student?: Student;
  classGroup?: ClassGroup;
  lang: Language;
  onClose: () => void;
}

const DOC_TITLES: Record<DocumentRequest['docType'], { ar: string; fr: string }> = {
  work_certificate: { ar: 'شهادة عمل رسمية', fr: 'ATTESTATION DE TRAVAIL' },
  monthly_payslip: { ar: 'كشف راتب شهري', fr: 'BULLETIN DE PAIE MENSUEL' },
  annual_payslip: { ar: 'كشف راتب سنوي إجمالي', fr: 'RELEVÉ ANNUEL DES SALAIRES' },
  school_certificate: { ar: 'شهادة مدرسية رسمية', fr: 'CERTIFICAT DE SCOLARITÉ' },
};

export const FulfilledDocumentModal: React.FC<FulfilledDocumentModalProps> = ({
  request,
  school,
  staffMember,
  student,
  classGroup,
  lang,
  onClose,
}) => {
  if (!request) return null;

  const title = DOC_TITLES[request.docType];
  const refNo = request.referenceNumber ?? `DOC-${school.code}-26-${request.id.slice(-4).toUpperCase()}`;
  const baseSalary = staffMember?.monthlySalary ?? 48000;
  const deduction = request.deductionAmount ?? staffMember?.absenceDeduction?.amount ?? 0;
  const netMonthly = request.netSalary ?? Math.max(0, baseSalary - deduction);
  const annualGross = baseSalary * 12;
  const annualDeductions = deduction;
  const annualNet = Math.max(0, annualGross - annualDeductions);

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-4 animate-fade-in print-modal-backdrop"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-3xl max-h-[93vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-slate-200 print-area keep-light animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar (no-print) */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-6 py-3.5 bg-slate-50 border-b border-slate-200 no-print">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2.5 py-1 rounded-lg bg-[#1E3A8A]/10 text-[#1E3A8A] font-mono text-[11px] font-bold">
              {refNo}
            </span>
            <p className="text-xs sm:text-sm font-bold text-slate-800 truncate">
              {lang === 'ar' ? title.ar : title.fr}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E]"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'طباعة / تحميل PDF' : 'Imprimer / PDF'}</span>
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

        {/* Printable A4 sheet */}
        <div className="p-7 sm:p-10 space-y-6 text-slate-900 bg-white">
          <div className="text-center space-y-0.5 pb-3 border-b border-slate-200">
            <p dir="rtl" className="text-sm sm:text-base font-extrabold text-slate-900">
              الجمهورية الجزائرية الديمقراطية الشعبية
            </p>
            <p dir="ltr" className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              République Algérienne Démocratique et Populaire
            </p>
          </div>

          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <SchoolBadge school={school} size="md" />
              <div>
                <p className="text-sm sm:text-base font-extrabold text-slate-900">
                  {school.nameAr}
                </p>
                <p className="text-[11px] text-slate-500">{school.nameFr}</p>
                <p className="text-[11px] text-slate-500">{school.addressAr}</p>
              </div>
            </div>
            <div className="text-end shrink-0 space-y-1">
              <BrandMark variant="lockup" theme="light" className="w-7 h-7 ms-auto" />
              <p dir="ltr" className="text-[11px] font-mono font-bold text-[#1E3A8A]">
                N° {refNo}
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {school.wilayaAr}، {formatShortDate(request.fulfilledAt ?? request.createdAt, lang)}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border-2 border-[#1E3A8A] bg-gradient-to-l from-[#1E3A8A]/5 to-[#0D9488]/5 px-5 py-4 text-center space-y-1">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E3A8A]">{title.ar}</h2>
            <p dir="ltr" className="text-xs font-bold text-[#0D9488] tracking-wide">
              {title.fr}
            </p>
          </div>

          {/* Content by document type */}
          {request.docType === 'school_certificate' && (
            <div className="rounded-2xl border border-slate-200 p-5 space-y-4 text-sm leading-8">
              <p dir="rtl">
                تشهد إدارة <strong>{school.nameAr}</strong> بأن التلميذ(ة){' '}
                <strong>{student?.fullNameAr ?? request.requesterNameAr}</strong>
                {student && (
                  <>
                    {' '}الحامل(ة) للرقم التعريفي{' '}
                    <span dir="ltr" className="font-mono text-xs font-bold text-[#1E3A8A] inline-block">
                      ({getStudentOfficialId(student)})
                    </span>
                  </>
                )}
                ، المولود(ة) بتاريخ{' '}
                <strong className="tabular-nums">
                  {student?.birthDate ?? '2020-05-14'}
                </strong>
                ، يزاول(تزاول) دراسته(ا) بصفة نظامية خلال السنة الدراسية{' '}
                <strong>2026/2027</strong> في قسم{' '}
                <strong>{classGroup?.nameAr ?? 'فوج البراعم'}</strong>.
              </p>
              <p dir="ltr" className="text-xs text-slate-600 pt-3 border-t border-slate-200 leading-relaxed">
                La direction de <strong>{school.nameFr}</strong> certifie que l’élève{' '}
                <strong>{student?.fullNameFr ?? request.requesterNameFr}</strong>
                {student ? ` (${getStudentOfficialId(student)})` : ''}, est régulièrement
                inscrit(e) pour l’année scolaire <strong>2026/2027</strong> en classe{' '}
                <strong>{classGroup?.nameFr ?? 'Groupe Baraem'}</strong>.
              </p>
            </div>
          )}

          {request.docType === 'work_certificate' && (
            <div className="rounded-2xl border border-slate-200 p-5 space-y-4 text-sm leading-8">
              <p dir="rtl">
                تشهد إدارة <strong>{school.nameAr}</strong> بأن السيد(ة){' '}
                <strong>{staffMember?.fullNameAr ?? request.requesterNameAr}</strong>
                {staffMember && (
                  <>
                    {' '}الحامل(ة) للرقم المهني{' '}
                    <span dir="ltr" className="font-mono text-xs font-bold text-[#1E3A8A] inline-block">
                      ({getStaffOfficialId(staffMember)})
                    </span>
                  </>
                )}
                ، يعمل(تعمل) لدى مؤسستنا بصفة{' '}
                <strong>{staffMember?.roleAr ?? 'مربية أطفال'}</strong> منذ تاريخ{' '}
                <strong className="tabular-nums">
                  {formatShortDate(staffMember?.hireDate ?? '2022-09-01', 'ar')}
                </strong>{' '}
                ولا يزال(تزال) يزاول مهامه إلى غاية يومنا هذا.
              </p>
              <p dir="ltr" className="text-xs text-slate-600 pt-3 border-t border-slate-200 leading-relaxed">
                La direction de <strong>{school.nameFr}</strong> atteste que M./Mme{' '}
                <strong>{staffMember?.fullNameFr ?? request.requesterNameFr}</strong>
                {staffMember ? ` (Matricule ${getStaffOfficialId(staffMember)})` : ''} est
                employé(e) en qualité de <strong>{staffMember?.roleFr ?? 'Éducatrice'}</strong>{' '}
                depuis le{' '}
                <strong>{formatShortDate(staffMember?.hireDate ?? '2022-09-01', 'fr')}</strong>.
              </p>
            </div>
          )}

          {(request.docType === 'monthly_payslip' || request.docType === 'annual_payslip') && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <div className="col-span-2">
                  <span className="text-slate-500 block">
                    {lang === 'ar' ? 'الموظف(ة)' : 'Employé(e)'}
                  </span>
                  <strong className="text-[#1E3A8A] text-sm">
                    {staffMember?.fullNameAr ?? request.requesterNameAr}
                  </strong>
                  {staffMember && (
                    <span dir="ltr" className="block font-mono text-[10px] font-bold text-[#0F766E]">
                      {getStaffOfficialId(staffMember)}
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-slate-500 block">
                    {lang === 'ar' ? 'الوظيفة' : 'Fonction'}
                  </span>
                  <strong>{staffMember?.roleAr ?? 'مربية أطفال'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">
                    {lang === 'ar' ? 'الفترة' : 'Période'}
                  </span>
                  <strong className="text-[#0F766E]">
                    {request.docType === 'annual_payslip'
                      ? lang === 'ar'
                        ? 'السنة المالية 2026'
                        : 'Année 2026'
                      : request.monthKey ?? '2026-12'}
                  </strong>
                </div>
              </div>

              <div className="rounded-xl border border-slate-300 overflow-hidden">
                <table className="w-full text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-[#1E3A8A] text-white">
                      <th className="py-2.5 px-4 text-start font-bold">
                        {lang === 'ar' ? 'البيان' : 'Rubrique'}
                      </th>
                      <th className="py-2.5 px-4 text-end font-bold">
                        {lang === 'ar' ? 'المستحقات (+)' : 'Gains (+)'}
                      </th>
                      <th className="py-2.5 px-4 text-end font-bold">
                        {lang === 'ar' ? 'الاقتطاعات (−)' : 'Retenues (−)'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    <tr>
                      <td className="py-3 px-4 font-bold">
                        {request.docType === 'annual_payslip'
                          ? lang === 'ar'
                            ? 'الأجر القاعدي السنوي (12 شهراً)'
                            : 'Salaire de base annuel (12 mois)'
                          : lang === 'ar'
                          ? 'الأجر القاعدي الشهري'
                          : 'Salaire de base mensuel'}
                      </td>
                      <td className="py-3 px-4 text-end font-extrabold tabular-nums text-slate-900">
                        {formatDZD(
                          request.docType === 'annual_payslip' ? annualGross : baseSalary,
                          lang
                        )}
                      </td>
                      <td className="py-3 px-4 text-end text-slate-400">—</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-semibold text-red-700">
                        {lang === 'ar'
                          ? `خصم الغيابات غير المبررة${staffMember?.absenceDeduction?.days ? ` (${staffMember.absenceDeduction.days} يوم)` : ''}`
                          : 'Retenue pour absences non justifiées'}
                      </td>
                      <td className="py-3 px-4 text-end text-slate-400">—</td>
                      <td className="py-3 px-4 text-end font-extrabold tabular-nums text-red-600">
                        {deduction > 0
                          ? formatDZD(
                              request.docType === 'annual_payslip' ? annualDeductions : deduction,
                              lang
                            )
                          : '0 دج'}
                      </td>
                    </tr>
                    <tr className="bg-[#F0FDFA]">
                      <td className="py-3.5 px-4 font-extrabold text-[#1E3A8A]">
                        {request.docType === 'annual_payslip'
                          ? lang === 'ar'
                            ? 'الصافي السنوي للدفع (Net Annuel)'
                            : 'Net annuel payable'
                          : lang === 'ar'
                          ? 'الصافي للدفع (Net à Payer)'
                          : 'Net à payer'}
                      </td>
                      <td
                        colSpan={2}
                        className="py-3.5 px-4 text-end text-lg font-extrabold text-[#0F766E] tabular-nums"
                      >
                        {formatDZD(
                          request.docType === 'annual_payslip' ? annualNet : netMonthly,
                          lang
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Stamp & signature */}
          <div className="pt-4 grid grid-cols-2 gap-8 text-xs text-center">
            <div className="space-y-12">
              <p className="font-bold text-slate-600">
                {lang === 'ar' ? 'توقيع المعني بالأمر' : 'Signature'}
              </p>
              <div className="border-t border-dashed border-slate-300 pt-1.5 text-slate-400">
                {request.requesterNameAr}
              </div>
            </div>
            <div className="space-y-2 flex flex-col items-center">
              <p className="font-bold text-[#1E3A8A]">
                {lang === 'ar' ? 'ختم وتوقيع الإدارة' : 'Cachet & Direction'}
              </p>
              <div className="w-20 h-20 rounded-full border-2 border-dashed border-[#1E3A8A]/50 flex flex-col items-center justify-center text-[9px] font-bold text-[#1E3A8A]/70 leading-tight -rotate-6">
                <span>{school.shortNameAr}</span>
                <span className="font-mono">{school.code}</span>
                <span>{school.wilayaAr}</span>
              </div>
              <div className="w-full border-t border-dashed border-slate-300 pt-1 text-[#1E3A8A] font-extrabold">
                {school.directorAr}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
