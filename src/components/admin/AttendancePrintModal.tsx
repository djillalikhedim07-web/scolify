import React from 'react';
import { Printer, X } from 'lucide-react';
import type {
  AcademicMonthMeta,
  Language,
  School,
} from '../../types';
import { BrandMark } from '../BrandMark';
import { SchoolBadge } from '../SchoolBadge';
import { TODAY_ISO } from '../../data/initialData';
import { formatShortDate } from '../../i18n';

export interface PrintableStudentRow {
  id: string;
  name: string;
  groupName: string;
  present: number;
  excused: number;
  unexcused: number;
  late: number;
  rate: number;
}

export interface PrintableStaffRow {
  id: string;
  name: string;
  role: string;
  workingDays: number;
  absentDays: number;
  lateCount: number;
  lateMinutes: number;
  leaveDays: number;
  rate: number;
}

export type AttendancePrintPayload =
  | {
      kind: 'students';
      monthMeta: AcademicMonthMeta;
      scopeLabel: string;
      isArchived: boolean;
      kpis: {
        rate: number;
        totalPresent: number;
        totalExcused: number;
        totalUnexcused: number;
        totalLate: number;
      };
      rows: PrintableStudentRow[];
    }
  | {
      kind: 'staff';
      monthMeta: AcademicMonthMeta;
      scopeLabel: string;
      isArchived: boolean;
      kpis: {
        rate: number;
        totalWorking: number;
        totalAbsent: number;
        totalLateMinutes: number;
        totalLeaves: number;
      };
      rows: PrintableStaffRow[];
    };

interface AttendancePrintModalProps {
  payload: AttendancePrintPayload | null;
  school: School;
  lang: Language;
  onClose: () => void;
}

export const AttendancePrintModal: React.FC<AttendancePrintModalProps> = ({
  payload,
  school,
  lang,
  onClose,
}) => {
  if (!payload) return null;

  const isStudents = payload.kind === 'students';
  const refNo = `ATT-${school.code}-${payload.monthMeta.key.replace('-', '')}-${
    isStudents ? 'STU' : 'STF'
  }`;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-4 animate-fade-in print-modal-backdrop"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="keep-light w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white text-slate-900 shadow-2xl border border-slate-200 print-area animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar (hidden when printing) */}
        <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 sticky top-0 z-10 no-print">
          <div className="text-xs font-bold text-slate-600">
            {lang === 'ar'
              ? 'معاينة الطباعة الرسمية (تنسيق A4)'
              : 'Aperçu avant impression officiel (Format A4)'}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E] transition-colors shadow-xs"
            >
              <Printer className="w-4 h-4" />
              <span>{lang === 'ar' ? 'طباعة / حفظ PDF' : 'Imprimer / PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-200/70 transition-colors"
              aria-label="Close"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {/* Formal A4 Sheet */}
        <div className="p-7 sm:p-10 space-y-6 bg-white text-slate-900">
          {/* Official Header */}
          <div className="pb-5 border-b-2 border-[#1E3A8A] flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-3">
              <BrandMark variant="lockup" theme="light" className="w-9 h-9" />
              <div className="flex items-center gap-2.5">
                <SchoolBadge school={school} size="sm" />
                <div>
                  <p className="text-sm font-extrabold text-slate-900">
                    {school.nameAr}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    {school.nameFr} · {school.wilayaAr} · {school.phone}
                  </p>
                </div>
              </div>
            </div>

            <div className="text-start sm:text-end space-y-1">
              <p className="text-[11px] font-bold text-[#0F766E]">
                الجمهورية الجزائرية الديمقراطية الشعبية
              </p>
              <p className="text-sm font-extrabold text-[#1E3A8A]">
                {isStudents
                  ? lang === 'ar'
                    ? 'التقرير الشهري الرسمي لحضور وغياب التلاميذ'
                    : 'Rapport Mensuel Officiel de Présence — Élèves'
                  : lang === 'ar'
                  ? 'التقرير الشهري الرسمي لحضور ومواظبة الموظفين'
                  : 'Rapport Mensuel Officiel de Présence — Personnel'}
              </p>
              <p dir="ltr" className="text-[11px] font-mono text-slate-500 tabular-nums">
                Ref: {refNo}
              </p>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                  payload.isArchived
                    ? 'bg-slate-100 text-slate-700 border-slate-300'
                    : 'bg-teal-50 text-[#0F766E] border-teal-200'
                }`}
              >
                {payload.isArchived
                  ? lang === 'ar'
                    ? 'نسخة مؤرشفة ومغلقة'
                    : 'Archive clôturée'
                  : lang === 'ar'
                  ? 'تقرير شهر جاري'
                  : 'Mois en cours'}
              </span>
            </div>
          </div>

          {/* Report Metadata Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs">
            <div>
              <p className="text-slate-500 font-semibold">
                {lang === 'ar' ? 'السنة الدراسية' : 'Année scolaire'}
              </p>
              <p className="font-extrabold text-slate-900 tabular-nums mt-0.5">
                {payload.monthMeta.academicYear}
              </p>
            </div>
            <div>
              <p className="text-slate-500 font-semibold">
                {lang === 'ar' ? 'الشهر' : 'Mois'}
              </p>
              <p className="font-extrabold text-slate-900 mt-0.5">
                {lang === 'ar'
                  ? payload.monthMeta.labelAr
                  : payload.monthMeta.labelFr}
              </p>
            </div>
            <div>
              <p className="text-slate-500 font-semibold">
                {isStudents
                  ? lang === 'ar'
                    ? 'النطاق / الفوج'
                    : 'Groupe / Portée'
                  : lang === 'ar'
                  ? 'القسم / الوظيفة'
                  : 'Fonction / Service'}
              </p>
              <p className="font-extrabold text-slate-900 mt-0.5 truncate">
                {payload.scopeLabel}
              </p>
            </div>
            <div>
              <p className="text-slate-500 font-semibold">
                {lang === 'ar' ? 'أيام التمدرس الفعلية' : 'Jours ouvrés'}
              </p>
              <p className="font-extrabold text-slate-900 tabular-nums mt-0.5">
                {payload.monthMeta.workingDays}{' '}
                {lang === 'ar' ? 'يوم' : 'jours'}
              </p>
            </div>
          </div>

          {/* Summary KPI Strip */}
          {payload.kind === 'students' ? (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="rounded-xl border border-slate-200 p-3 text-center">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'نسبة الحضور' : 'Taux'}
                </p>
                <p className="text-xl font-extrabold text-[#1E3A8A] tabular-nums mt-0.5">
                  {payload.kpis.rate}%
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3 text-center">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'أيام الحضور' : 'Présences'}
                </p>
                <p className="text-xl font-extrabold text-[#0F766E] tabular-nums mt-0.5">
                  {payload.kpis.totalPresent}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3 text-center">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'غياب مبرر' : 'Justifiés'}
                </p>
                <p className="text-xl font-extrabold text-[#1E3A8A] tabular-nums mt-0.5">
                  {payload.kpis.totalExcused}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3 text-center">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'غياب غير مبرر' : 'Injustifiés'}
                </p>
                <p className="text-xl font-extrabold text-red-700 tabular-nums mt-0.5">
                  {payload.kpis.totalUnexcused}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3 text-center">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'التأخرات' : 'Retards'}
                </p>
                <p className="text-xl font-extrabold text-[#B45309] tabular-nums mt-0.5">
                  {payload.kpis.totalLate}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="rounded-xl border border-slate-200 p-3 text-center">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'نسبة المواظبة' : 'Assiduité'}
                </p>
                <p className="text-xl font-extrabold text-[#1E3A8A] tabular-nums mt-0.5">
                  {payload.kpis.rate}%
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3 text-center">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'أيام العمل' : 'Travaillés'}
                </p>
                <p className="text-xl font-extrabold text-[#0F766E] tabular-nums mt-0.5">
                  {payload.kpis.totalWorking}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3 text-center">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'أيام الغياب' : 'Absences'}
                </p>
                <p className="text-xl font-extrabold text-red-700 tabular-nums mt-0.5">
                  {payload.kpis.totalAbsent}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3 text-center">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'دقائق التأخر' : 'Retards (min)'}
                </p>
                <p className="text-xl font-extrabold text-[#B45309] tabular-nums mt-0.5">
                  {payload.kpis.totalLateMinutes}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3 text-center">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'العطل المعتمدة' : 'Congés'}
                </p>
                <p className="text-xl font-extrabold text-[#1E3A8A] tabular-nums mt-0.5">
                  {payload.kpis.totalLeaves}
                </p>
              </div>
            </div>
          )}

          {/* Printable Table */}
          <div className="border border-slate-300 rounded-xl overflow-hidden">
            <table className="w-full text-xs border-collapse">
              <thead className="bg-slate-100 text-slate-800 border-b border-slate-300">
                {payload.kind === 'students' ? (
                  <tr>
                    <th className="py-2.5 px-3 text-center font-extrabold border-e border-slate-200 w-10">
                      #
                    </th>
                    <th className="py-2.5 px-3 text-start font-extrabold border-e border-slate-200">
                      {lang === 'ar' ? 'اسم التلميذ(ة)' : "Nom de l'élève"}
                    </th>
                    <th className="py-2.5 px-3 text-start font-extrabold border-e border-slate-200">
                      {lang === 'ar' ? 'الفوج / القسم' : 'Groupe'}
                    </th>
                    <th className="py-2.5 px-2 text-center font-extrabold border-e border-slate-200">
                      {lang === 'ar' ? 'حضور' : 'Prés.'}
                    </th>
                    <th className="py-2.5 px-2 text-center font-extrabold border-e border-slate-200">
                      {lang === 'ar' ? 'مبرر' : 'Just.'}
                    </th>
                    <th className="py-2.5 px-2 text-center font-extrabold border-e border-slate-200">
                      {lang === 'ar' ? 'غير مبرر' : 'Injust.'}
                    </th>
                    <th className="py-2.5 px-2 text-center font-extrabold border-e border-slate-200">
                      {lang === 'ar' ? 'تأخر' : 'Ret.'}
                    </th>
                    <th className="py-2.5 px-3 text-center font-extrabold">
                      {lang === 'ar' ? 'النسبة' : 'Taux'}
                    </th>
                  </tr>
                ) : (
                  <tr>
                    <th className="py-2.5 px-3 text-center font-extrabold border-e border-slate-200 w-10">
                      #
                    </th>
                    <th className="py-2.5 px-3 text-start font-extrabold border-e border-slate-200">
                      {lang === 'ar' ? 'اسم الموظف' : "Nom de l'employé"}
                    </th>
                    <th className="py-2.5 px-3 text-start font-extrabold border-e border-slate-200">
                      {lang === 'ar' ? 'الوظيفة' : 'Fonction'}
                    </th>
                    <th className="py-2.5 px-2 text-center font-extrabold border-e border-slate-200">
                      {lang === 'ar' ? 'أيام العمل' : 'Trav.'}
                    </th>
                    <th className="py-2.5 px-2 text-center font-extrabold border-e border-slate-200">
                      {lang === 'ar' ? 'غياب' : 'Abs.'}
                    </th>
                    <th className="py-2.5 px-2 text-center font-extrabold border-e border-slate-200">
                      {lang === 'ar' ? 'تأخر (عدد/د)' : 'Retards'}
                    </th>
                    <th className="py-2.5 px-2 text-center font-extrabold border-e border-slate-200">
                      {lang === 'ar' ? 'عطل' : 'Congés'}
                    </th>
                    <th className="py-2.5 px-3 text-center font-extrabold">
                      {lang === 'ar' ? 'النسبة' : 'Taux'}
                    </th>
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-slate-200">
                {payload.kind === 'students'
                  ? payload.rows.map((r, i) => (
                      <tr key={r.id} className={i % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                        <td className="py-2 px-3 text-center tabular-nums text-slate-500 border-e border-slate-200">
                          {i + 1}
                        </td>
                        <td className="py-2 px-3 font-bold text-slate-900 border-e border-slate-200">
                          {r.name}
                        </td>
                        <td className="py-2 px-3 text-slate-600 border-e border-slate-200">
                          {r.groupName}
                        </td>
                        <td className="py-2 px-2 text-center font-bold text-[#0F766E] tabular-nums border-e border-slate-200">
                          {r.present}
                        </td>
                        <td className="py-2 px-2 text-center font-bold text-[#1E3A8A] tabular-nums border-e border-slate-200">
                          {r.excused}
                        </td>
                        <td className="py-2 px-2 text-center font-bold text-red-700 tabular-nums border-e border-slate-200">
                          {r.unexcused}
                        </td>
                        <td className="py-2 px-2 text-center font-bold text-[#B45309] tabular-nums border-e border-slate-200">
                          {r.late}
                        </td>
                        <td className="py-2 px-3 text-center font-extrabold text-slate-900 tabular-nums">
                          {r.rate}%
                        </td>
                      </tr>
                    ))
                  : payload.rows.map((r, i) => (
                      <tr key={r.id} className={i % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                        <td className="py-2 px-3 text-center tabular-nums text-slate-500 border-e border-slate-200">
                          {i + 1}
                        </td>
                        <td className="py-2 px-3 font-bold text-slate-900 border-e border-slate-200">
                          {r.name}
                        </td>
                        <td className="py-2 px-3 text-slate-600 border-e border-slate-200">
                          {r.role}
                        </td>
                        <td className="py-2 px-2 text-center font-bold text-[#0F766E] tabular-nums border-e border-slate-200">
                          {r.workingDays}
                        </td>
                        <td className="py-2 px-2 text-center font-bold text-red-700 tabular-nums border-e border-slate-200">
                          {r.absentDays}
                        </td>
                        <td className="py-2 px-2 text-center font-bold text-[#B45309] tabular-nums border-e border-slate-200">
                          {r.lateCount} ({r.lateMinutes}m)
                        </td>
                        <td className="py-2 px-2 text-center font-bold text-[#1E3A8A] tabular-nums border-e border-slate-200">
                          {r.leaveDays}
                        </td>
                        <td className="py-2 px-3 text-center font-extrabold text-slate-900 tabular-nums">
                          {r.rate}%
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>

          {/* Official Footer with Date & Director Stamp/Signature */}
          <div className="pt-6 mt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-6 text-xs">
            <div className="space-y-1 text-slate-600">
              <p>
                {lang === 'ar' ? 'حرر في:' : 'Fait à :'}{' '}
                <strong className="text-slate-900">
                  {lang === 'ar' ? school.wilayaAr : school.wilayaFr}
                </strong>
              </p>
              <p className="tabular-nums">
                {lang === 'ar' ? 'تاريخ إصدار التقرير:' : "Date d'édition :"}{' '}
                <strong className="text-slate-900">
                  {formatShortDate(TODAY_ISO, lang)}
                </strong>
              </p>
              <p className="text-[10px] text-slate-400 pt-1">
                {lang === 'ar'
                  ? 'وثيقة رسمية مولدة آلياً عبر منصة Scolify للتسيير المدرسي.'
                  : 'Document officiel généré automatiquement par Scolify.'}
              </p>
            </div>

            <div className="w-full sm:w-64 text-center space-y-10">
              <p className="font-extrabold text-[#1E3A8A]">
                {lang === 'ar'
                  ? 'ختم وتوقيع المدير'
                  : 'Cachet et Signature du Directeur'}
              </p>
              <div className="border-t border-dashed border-slate-400 pt-1.5 text-slate-700 font-bold">
                {lang === 'ar' ? school.directorAr : school.directorFr}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
