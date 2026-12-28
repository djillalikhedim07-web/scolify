import React from 'react';
import { Award, Printer, ShieldOff, X } from 'lucide-react';
import type { ClassGroup, GradeSubject, Language, School, Student } from '../types';
import {
  getAppreciation,
  QUALITATIVE_META,
  type ComputedReportCard,
} from '../utils/pedagogy';
import { BrandMark } from './BrandMark';
import { SchoolBadge } from './SchoolBadge';
import { getStudentOfficialId } from '../utils/officialIds';

interface ReportCardModalProps {
  open: boolean;
  onClose: () => void;
  student: Student | null;
  school: School;
  classGroup?: ClassGroup;
  grades?: GradeSubject[];
  reportCard?: ComputedReportCard;
  annualSummary?: {
    annualAverage: number;
    hasNumeric: boolean;
    t1Avg: number;
    t2Avg: number;
    t3Avg: number;
    promoted: boolean;
  };
  termLabel?: string;
  lang: Language;
}

export const ReportCardModal: React.FC<ReportCardModalProps> = ({
  open,
  onClose,
  student,
  school,
  classGroup,
  grades = [],
  reportCard,
  annualSummary,
  termLabel,
  lang,
}) => {
  if (!open || !student) return null;

  const usingConnected = Boolean(reportCard && reportCard.rows.length > 0);
  const legacyTotalCoeff = grades.reduce((s, g) => s + g.coefficient, 0);
  const legacyWeightedSum = grades.reduce((s, g) => s + g.score * g.coefficient, 0);
  const legacyAvg = legacyTotalCoeff > 0 ? legacyWeightedSum / legacyTotalCoeff : 0;

  const average = usingConnected ? reportCard!.average : legacyAvg;
  const totalCoeff = usingConnected ? reportCard!.totalCoeff : legacyTotalCoeff;
  const hasNumeric = usingConnected ? reportCard!.hasNumeric : grades.length > 0;
  const appreciation = getAppreciation(average, lang, hasNumeric);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in print-modal-backdrop"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-slate-200 print-area keep-light animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-white px-6 pt-6 pb-4 border-b-2 border-[#1E3A8A] flex items-start justify-between gap-4">
          <div className="space-y-2">
            <BrandMark variant="lockup" theme="light" className="w-9 h-9" />
            <div className="flex items-center gap-2">
              <SchoolBadge school={school} size="sm" />
              <div>
                <p className="text-sm font-extrabold text-slate-900">
                  {lang === 'ar' ? school.nameAr : school.nameFr}
                </p>
                <p className="text-[11px] text-slate-500">
                  {termLabel ??
                    (lang === 'ar'
                      ? 'كشف النقاط الفصلي — الفصل الأول 2026/2027'
                      : 'Bulletin scolaire — Trimestre 1 (2026/2027)')}
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 no-print"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Student info strip */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-2xl bg-slate-50 border border-slate-100 p-4 text-xs">
            <div>
              <p className="text-slate-500">{lang === 'ar' ? 'التلميذ(ة)' : 'Élève'}</p>
              <p className="font-extrabold text-slate-900 text-sm mt-0.5">
                {lang === 'ar' ? student.fullNameAr : student.fullNameFr}
              </p>
            </div>
            <div>
              <p className="text-slate-500">{lang === 'ar' ? 'الرقم التعريفي' : 'ID Élève'}</p>
              <p dir="ltr" className="font-mono font-extrabold text-[#1E3A8A] text-xs mt-1 text-start">
                {getStudentOfficialId(student)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">{lang === 'ar' ? 'القسم / الفوج' : 'Classe'}</p>
              <p className="font-bold text-slate-900 text-sm mt-0.5">
                {classGroup ? (lang === 'ar' ? classGroup.nameAr : classGroup.nameFr) : '—'}
              </p>
            </div>
            <div>
              <p className="text-slate-500">{lang === 'ar' ? 'ولي الأمر' : 'Parent'}</p>
              <p className="font-bold text-slate-900 text-sm mt-0.5">
                {lang === 'ar' ? student.parentNameAr : student.parentNameFr}
              </p>
            </div>
          </div>

          {/* Grades table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-xs font-bold border-b border-slate-200">
                  <th className="py-3 px-4 text-start">{lang === 'ar' ? 'المادة / النشاط' : 'Matière'}</th>
                  <th className="py-3 px-3 text-center">{lang === 'ar' ? 'المعامل' : 'Coeff.'}</th>
                  <th className="py-3 px-3 text-center">{lang === 'ar' ? 'العلامة / التقييم' : 'Note / Éval.'}</th>
                  <th className="py-3 px-4 text-start">{lang === 'ar' ? 'ملاحظة المربية' : 'Appréciation'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usingConnected
                  ? reportCard!.rows.map(({ subject, entry, exemption }) => (
                      <tr key={subject.id} className={exemption ? 'bg-amber-50/40' : ''}>
                        <td className="py-3 px-4 font-bold text-slate-900">
                          {lang === 'ar' ? subject.nameAr : subject.nameFr}
                        </td>
                        <td className="py-3 px-3 text-center font-semibold text-slate-600 tabular-nums">
                          {exemption ? (
                            <span className="line-through text-slate-400">{subject.coefficient}</span>
                          ) : (
                            subject.coefficient
                          )}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {exemption ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold">
                              <ShieldOff className="w-3 h-3" />
                              <span>{lang === 'ar' ? 'مُعفى' : 'Dispensé'}</span>
                            </span>
                          ) : subject.evaluationMode === 'qualitative' ? (
                            entry?.qualitative ? (
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                  QUALITATIVE_META[entry.qualitative].badgeClass
                                }`}
                              >
                                {QUALITATIVE_META[entry.qualitative][lang]}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )
                          ) : typeof entry?.score === 'number' ? (
                            <span className="font-extrabold text-[#1E3A8A] tabular-nums">
                              {entry.score.toFixed(1)}{' '}
                              <span className="text-xs font-medium text-slate-400">
                                /{subject.evaluationMode === 'numeric10' ? 10 : 20}
                              </span>
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {exemption
                            ? lang === 'ar'
                              ? exemption.reasonAr
                              : exemption.reasonFr
                            : (lang === 'ar' ? entry?.remarkAr : entry?.remarkFr) || '—'}
                        </td>
                      </tr>
                    ))
                  : grades.map((g) => (
                      <tr key={g.id}>
                        <td className="py-3 px-4 font-bold text-slate-900">
                          {lang === 'ar' ? g.subjectAr : g.subjectFr}
                        </td>
                        <td className="py-3 px-3 text-center font-semibold text-slate-600 tabular-nums">
                          {g.coefficient}
                        </td>
                        <td className="py-3 px-3 text-center font-extrabold text-[#1E3A8A] tabular-nums">
                          {g.score.toFixed(1)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {lang === 'ar' ? g.remarkAr : g.remarkFr}
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>

          {usingConnected && reportCard!.exemptCount > 0 && (
            <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2">
              {lang === 'ar'
                ? `ملاحظة: تم استثناء ${reportCard!.exemptCount} مادة مُعفاة من حساب المعدل الفصلي (مجموع المعاملات المحتسب: ${totalCoeff} بدلاً من ${reportCard!.nominalCoeff}).`
                : `Note : ${reportCard!.exemptCount} matière(s) dispensée(s) exclue(s) du calcul (coefficients retenus : ${totalCoeff} sur ${reportCard!.nominalCoeff}).`}
            </p>
          )}

          {/* Average highlight */}
          <div className="rounded-2xl bg-[#F0FDFA] border border-[#0D9488]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-[#0D9488] text-white flex items-center justify-center shrink-0">
                <Award className="w-5 h-5" />
              </span>
              <div>
                <p className="text-xs font-semibold text-[#0F766E]">
                  {lang === 'ar' ? 'التقدير العام' : 'Décision / Mention'}
                </p>
                <p className="text-sm font-extrabold text-slate-900">{appreciation}</p>
              </div>
            </div>
            <div className="sm:text-end">
              <p className="text-xs font-medium text-[#0F766E]">
                {hasNumeric
                  ? lang === 'ar'
                    ? `المعدل الفصلي (المعاملات: ${totalCoeff})`
                    : `Moyenne générale (Coeff. ${totalCoeff})`
                  : lang === 'ar'
                  ? 'نمط التقييم'
                  : 'Mode'}
              </p>
              {hasNumeric ? (
                <p className="text-3xl font-extrabold text-[#1E3A8A] tabular-nums leading-none mt-0.5">
                  {average.toFixed(2)} <span className="text-base text-slate-500">/ 20</span>
                </p>
              ) : (
                <p className="text-xl font-extrabold text-[#1E3A8A] mt-0.5">
                  {lang === 'ar' ? 'تقييم مهارات' : 'Qualitatif'}
                </p>
              )}
            </div>
          </div>

          {annualSummary && annualSummary.hasNumeric && (
            <div
              className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                annualSummary.promoted
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-amber-50 border-amber-200'
              }`}
            >
              <div className="space-y-1">
                <p className="text-xs font-extrabold text-slate-800">
                  {lang === 'ar'
                    ? 'النتيجة السنوية النهائية (معدل الفصول الثلاثة)'
                    : 'Résultat annuel final (Moyenne T1 + T2 + T3)'}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-600 tabular-nums">
                  <span>T1: {annualSummary.t1Avg.toFixed(2)}</span>
                  <span>·</span>
                  <span>T2: {annualSummary.t2Avg.toFixed(2)}</span>
                  <span>·</span>
                  <span>T3: {annualSummary.t3Avg.toFixed(2)}</span>
                </div>
              </div>
              <div className="sm:text-end space-y-1">
                <p className="text-2xl font-extrabold text-[#1E3A8A] tabular-nums leading-none">
                  {annualSummary.annualAverage.toFixed(2)} <span className="text-sm text-slate-500">/ 20</span>
                </p>
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                    annualSummary.promoted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-500 text-slate-950'
                  }`}
                >
                  {annualSummary.promoted
                    ? lang === 'ar'
                      ? 'ناجح ومنتقل إلى المستوى الأعلى'
                      : 'Admis(e) au niveau supérieur'
                    : lang === 'ar'
                    ? 'يحتاج إلى دعم ومرافقة'
                    : 'Soutien pédagogique recommandé'}
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2.5 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 h-11 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] inline-flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>{lang === 'ar' ? 'طباعة / تحميل PDF' : 'Imprimer / Télécharger PDF'}</span>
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
