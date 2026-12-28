import React from 'react';
import { Award, CheckCircle2, Clock, Printer, ShieldOff, Users, X } from 'lucide-react';
import type {
  ClassGroup,
  Language,
  PrimaryStudentEval,
  School,
  Student,
  TermKey,
} from '../../types';
import { tr } from '../../i18n';
import {
  computePrimaryAnnualOutcome,
  computePrimaryTermResult,
  DECISION_META,
  generateSmart1APRemark,
  getPrimarySubjectBreakdown,
  getSubjectsForLevel,
  MASTERY_META,
  PRIMARY_LEVEL_META,
} from '../../data/algerianPrimaryRules';
import { TERM_META } from '../../utils/pedagogy';
import { BrandMark } from '../BrandMark';
import { SchoolBadge } from '../SchoolBadge';
import { getStudentOfficialId } from '../../utils/officialIds';

interface PrimaryReportCardModalProps {
  open: boolean;
  onClose: () => void;
  student: Student | null;
  school: School;
  classGroup?: ClassGroup;
  record: PrimaryStudentEval | null;
  term: TermKey;
  tamazightEnabled: boolean;
  lang: Language;
}

export const PrimaryReportCardModal: React.FC<PrimaryReportCardModalProps> = ({
  open,
  onClose,
  student,
  school,
  classGroup,
  record,
  term,
  tamazightEnabled,
  lang,
}) => {
  if (!open || !student || !record) return null;

  const levelMeta = PRIMARY_LEVEL_META[record.level];
  const subjects = getSubjectsForLevel(record.level, term, tamazightEnabled);
  const termResult = computePrimaryTermResult(record.level, term, record, tamazightEnabled);
  const outcome = computePrimaryAnnualOutcome(record.level, record, tamazightEnabled);
  const absenceHours = record.absenceHoursByTerm[term] ?? 0;
  const generalRemark =
    record.level === '1ap' && !record.generalRemarkManualByTerm?.[term]
      ? record.generalRemarkByTerm[term] ||
        generateSmart1APRemark(record.masteryByTerm[term], record.exemptSubjectIds)
      : record.generalRemarkByTerm[term] ?? '';
  const decisionInfo = DECISION_META[outcome.finalDecision];
  const isTerm3 = term === 't3';

  const hasForeignLangTeacher =
    record.level === '3ap' || record.level === '4ap' || record.level === '5ap';
  const arabicTeacherDisplay =
    lang === 'ar'
      ? classGroup?.arabicTeacherAr || classGroup?.teacherAr || '—'
      : classGroup?.arabicTeacherFr || classGroup?.teacherFr || classGroup?.arabicTeacherAr || '—';
  const peTeacherDisplay =
    lang === 'ar'
      ? classGroup?.peTeacherAr || '—'
      : classGroup?.peTeacherFr || classGroup?.peTeacherAr || '—';
  const foreignTeacherDisplay =
    lang === 'ar'
      ? classGroup?.foreignLangTeacherAr || '—'
      : classGroup?.foreignLangTeacherFr || classGroup?.foreignLangTeacherAr || '—';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-3 sm:p-4 animate-fade-in print-modal-backdrop"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-3xl max-h-[94vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-slate-200 print-area keep-light animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Official Algerian Primary Header */}
        <div className="bg-white px-6 pt-6 pb-4 border-b-2 border-[#1E3A8A] flex items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex items-center gap-3">
              <BrandMark variant="lockup" theme="light" className="w-9 h-9" />
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#1E3A8A] text-[10px] font-extrabold">
                {tr(lang, 'الطور الابتدائي — سُلّم /10', 'Cycle Primaire — Barème /10', 'Primary School — /10 Scale')}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <SchoolBadge school={school} size="sm" />
              <div>
                <p className="text-sm font-extrabold text-slate-900">
                  {lang === 'ar' ? school.nameAr : school.nameFr}
                </p>
                <p className="text-[11px] text-slate-500">
                  {tr(lang, levelMeta.labelAr, levelMeta.labelFr, levelMeta.labelEn)} ·{' '}
                  {tr(lang, TERM_META[term].ar, TERM_META[term].fr, TERM_META[term].en)} · 2026/2027
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 no-print"
            aria-label={tr(lang, 'إغلاق', 'Fermer', 'Close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Student Metadata */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs">
            <div>
              <p className="text-slate-500">{tr(lang, 'التلميذ(ة)', 'Élève', 'Student')}</p>
              <p className="font-extrabold text-slate-900 text-sm mt-0.5">
                {lang === 'ar' ? student.fullNameAr : student.fullNameFr}
              </p>
            </div>
            <div>
              <p className="text-slate-500">{tr(lang, 'الرقم التعريفي', 'Matricule', 'Student ID')}</p>
              <p dir="ltr" className="font-mono font-extrabold text-[#1E3A8A] text-xs mt-1 text-start">
                {getStudentOfficialId(student)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">{tr(lang, 'المستوى الرسمي', 'Niveau officiel', 'Official Level')}</p>
              <p className="font-bold text-slate-900 text-xs mt-1">
                {tr(lang, levelMeta.shortAr, levelMeta.shortFr, levelMeta.shortFr)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">
                {tr(lang, 'عدد الغيابات بالساعات', 'Absences (heures)', 'Absence Hours')}
              </p>
              <p className="font-extrabold text-slate-900 text-sm mt-0.5 tabular-nums flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#0D9488]" />
                <span>
                  {absenceHours} {tr(lang, 'ساعة', 'h', 'hrs')}
                </span>
              </p>
            </div>
          </div>

          {/* Subjects Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-xs font-extrabold border-b border-slate-200">
                  <th className="py-3 px-4 text-start">{tr(lang, 'المادة / الميدان', 'Matière / Domaine', 'Subject / Domain')}</th>
                  {record.level === '1ap' ? (
                    <th className="py-3 px-3 text-center">
                      {tr(lang, 'مستوى التملّك (أ / ب / ج / د)', 'Niveau de maîtrise', 'Mastery Level')}
                    </th>
                  ) : (
                    <>
                      <th className="py-3 px-2.5 text-center">
                        {tr(lang, 'التقويم المستمر', 'Contrôle continu', 'Continuous Assess.')}
                      </th>
                      <th className="py-3 px-2.5 text-center">
                        {tr(lang, 'نقطة الاختبار', 'Note d’examen', 'Term Exam')}
                      </th>
                      <th className="py-3 px-2.5 text-center bg-blue-50/70">
                        {tr(lang, 'معدل المادة (/10)', 'Moy. matière (/10)', 'Subject Avg (/10)')}
                      </th>
                      {isTerm3 && (
                        <th className="py-3 px-2.5 text-center">
                          {tr(lang, 'المعدل السنوي', 'Moy. annuelle', 'Annual')}
                        </th>
                      )}
                    </>
                  )}
                  <th className="py-3 px-4 text-start">{tr(lang, 'ملاحظة بيداغوجية', 'Appréciation', 'Remark')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subjects.map((subj) => {
                  const isExempt = record.exemptSubjectIds.includes(subj.id);
                  const is3apEngT1 = record.level === '3ap' && term === 't1' && subj.id === 'english';
                  const masteryVal = record.masteryByTerm[term]?.[subj.id] ?? 'أ';
                  const breakdown = getPrimarySubjectBreakdown(record.level, term, record, subj.id);
                  const scoreVal = breakdown.subjectAverage ?? 0;
                  const subjAnnual = outcome.allSubjectAnnuals.find((a) => a.subjectId === subj.id);

                  return (
                    <tr key={subj.id} className={isExempt ? 'bg-slate-50/70' : is3apEngT1 ? 'bg-indigo-50/40' : ''}>
                      <td className="py-2.5 px-4 font-bold text-slate-900">
                        {lang === 'ar' ? subj.displayNameAr : lang === 'en' ? subj.nameEn : subj.nameFr}
                      </td>

                      {record.level === '1ap' ? (
                        <td className="py-2.5 px-3 text-center">
                          {isExempt ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
                              <ShieldOff className="w-3 h-3" />
                              {tr(lang, 'مُعفى', 'Dispensé', 'Exempt')}
                            </span>
                          ) : (
                            <span
                              className={`inline-block px-3 py-0.5 rounded-full border text-xs font-extrabold ${MASTERY_META[masteryVal].badgeClass}`}
                            >
                              {tr(
                                lang,
                                MASTERY_META[masteryVal].labelAr,
                                MASTERY_META[masteryVal].labelFr,
                                MASTERY_META[masteryVal].labelEn
                              )}
                            </span>
                          )}
                        </td>
                      ) : isExempt ? (
                        <td colSpan={isTerm3 ? 4 : 3} className="py-2.5 px-3 text-center">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                            <ShieldOff className="w-3 h-3" />
                            {tr(lang, 'مُعفى — مستثنى من المعدل', 'Dispensé — Exclu', 'Exempt — Excluded')}
                          </span>
                        </td>
                      ) : is3apEngT1 ? (
                        <td colSpan={isTerm3 ? 4 : 3} className="py-2.5 px-3 text-center">
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-indigo-100 text-[#1E3A8A] text-[10px] font-extrabold">
                            {tr(lang, 'ملاحظة وصفية فقط (غير محتسبة رقمياً)', 'Descriptif uniquement (non comptée)', 'Descriptive Only (Excluded)')}
                          </span>
                        </td>
                      ) : (
                        <>
                          {/* Continuous Assessment column: "—" for the 5 Core Knowledge Subjects */}
                          <td className="py-2.5 px-2.5 text-center tabular-nums text-slate-700">
                            {breakdown.mode === 'exam_only' || breakdown.caScore === null ? (
                              <span className="font-bold text-slate-400">—</span>
                            ) : (
                              <span className="font-semibold">{breakdown.caScore.toFixed(2)}</span>
                            )}
                          </td>

                          {/* Term Exam Score column: "—" for Awakening Subjects */}
                          <td className="py-2.5 px-2.5 text-center tabular-nums text-slate-700">
                            {breakdown.mode === 'ca_only' || breakdown.examScore === null ? (
                              <span className="font-bold text-slate-400">—</span>
                            ) : (
                              <span className="font-semibold">{breakdown.examScore.toFixed(2)}</span>
                            )}
                          </td>

                          {/* Subject Average (/10): identical to Exam Score for the 5 Core Knowledge Subjects */}
                          <td className="py-2.5 px-2.5 text-center tabular-nums bg-blue-50/40">
                            <span
                              className={`font-extrabold ${
                                scoreVal >= 5 ? 'text-[#1E3A8A]' : 'text-red-600'
                              }`}
                            >
                              {scoreVal.toFixed(2)} / 10
                            </span>
                          </td>

                          {isTerm3 && (
                            <td className="py-2.5 px-2.5 text-center tabular-nums">
                              {subjAnnual ? (
                                <div className="space-y-0.5">
                                  <span
                                    className={`font-extrabold ${
                                      subjAnnual.finalAnnual >= 5 ? 'text-emerald-700' : 'text-red-600'
                                    }`}
                                  >
                                    {subjAnnual.finalAnnual.toFixed(2)} / 10
                                  </span>
                                  {subjAnnual.remedialScore !== undefined && (
                                    <span className="block text-[9px] font-bold text-teal-700">
                                      {tr(
                                        lang,
                                        `استدراك: ${subjAnnual.remedialScore.toFixed(2)}`,
                                        `Ratt. : ${subjAnnual.remedialScore.toFixed(2)}`,
                                        `Rem: ${subjAnnual.remedialScore.toFixed(2)}`
                                      )}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          )}
                        </>
                      )}

                      <td className="py-2.5 px-4 text-xs text-slate-600">
                        {isExempt
                          ? tr(lang, 'مستثناة من المعدل', 'Exclue du calcul', 'Excluded from avg')
                          : is3apEngT1
                          ? record.englishT1Remark || tr(lang, 'غير محتسبة رقمياً في ف1', 'Non comptée en T1', 'Not counted in T1')
                          : record.level === '1ap'
                          ? tr(lang, 'تقويم مستمر بمستوى التملّك', 'Évaluation par maîtrise', 'Mastery-based')
                          : (scoreVal >= 8
                              ? tr(lang, 'ممتاز', 'Excellent', 'Excellent')
                              : scoreVal >= 6.5
                              ? tr(lang, 'جيد جداً', 'Très bien', 'Very Good')
                              : scoreVal >= 5
                              ? tr(lang, 'مقبول / متوسط', 'Passable', 'Pass')
                              : tr(lang, 'دون المعدل (دعم)', 'À soutenir', 'Needs Support'))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Summary / Averages / Decision Box */}
          {record.level === '1ap' ? (
            <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1E3A8A]">
                  <Award className="w-4 h-4" />
                  {tr(lang, 'السنة الأولى ابتدائي — بدون معدل رقمي', '1AP — Sans moyenne chiffrée', '1AP — No Numeric Average')}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white border border-indigo-200 text-[#1E3A8A] text-xs font-bold tabular-nums">
                  {tr(lang, `الغيابات: ${absenceHours} ساعة`, `Absences : ${absenceHours} h`, `Absences: ${absenceHours} hrs`)}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                <strong>{tr(lang, 'الملاحظة العامة:', 'Appréciation générale :', 'General Remark:')}</strong>{' '}
                {generalRemark || tr(lang, 'أداء تربوي حسن ومواظبة منتظمة.', 'Bon rendement pédagogique.', 'Good educational progress.')}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
                <p className="text-xs font-bold text-slate-500">
                  {tr(
                    lang,
                    `معدل ${TERM_META[term].ar} (القاسم: ${termResult.denominator} مادة)`,
                    `Moyenne ${TERM_META[term].fr} (Diviseur : ${termResult.denominator})`,
                    `${TERM_META[term].en} Average (Denominator: ${termResult.denominator})`
                  )}
                </p>
                <p className="text-3xl font-extrabold text-[#1E3A8A] tabular-nums">
                  {(termResult.average ?? 0).toFixed(2)}{' '}
                  <span className="text-sm font-bold text-slate-500">/ 10</span>
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {tr(
                    lang,
                    `المجموع: ${termResult.sum.toFixed(2)} ÷ ${termResult.denominator}`,
                    `Somme : ${termResult.sum.toFixed(2)} ÷ ${termResult.denominator}`,
                    `Sum: ${termResult.sum.toFixed(2)} ÷ ${termResult.denominator}`
                  )}
                </p>
              </div>

              {isTerm3 ? (
                <div className="rounded-2xl bg-[#F0FDFA] border border-[#0D9488]/30 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-600 tabular-nums">
                    <span>T1: {(outcome.t1.average ?? 0).toFixed(2)}</span>
                    <span>·</span>
                    <span>T2: {(outcome.t2.average ?? 0).toFixed(2)}</span>
                    <span>·</span>
                    <span>T3: {(outcome.t3.average ?? 0).toFixed(2)}</span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#0F766E]">
                      {outcome.postRemedialAverage !== null
                        ? tr(lang, 'المعدل بعد الاستدراك', 'Moy. après rattrapage', 'Post-Remedial Avg')
                        : tr(lang, 'المعدل السنوي (T1+T2+T3)/3', 'Moyenne annuelle', 'Annual Average')}
                    </span>
                    <span className="text-2xl font-extrabold text-[#1E3A8A] tabular-nums">
                      {(outcome.postRemedialAverage ?? outcome.annualAverage ?? 0).toFixed(2)} / 10
                    </span>
                  </div>
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-extrabold ${decisionInfo.badgeClass}`}>
                    {tr(lang, decisionInfo.ar, decisionInfo.fr, decisionInfo.en)}
                  </span>
                </div>
              ) : (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex flex-col justify-center gap-1">
                  <p className="text-xs font-bold text-slate-500">
                    {tr(lang, 'الملاحظة العامة', 'Appréciation générale', 'General Remark')}
                  </p>
                  <p className="text-xs sm:text-sm font-semibold text-slate-800">
                    {generalRemark || '—'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Remedial Exam Subject List if Applicable */}
          {isTerm3 && outcome.remedialEligible && outcome.remedialSubjects.length > 0 && (
            <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 space-y-2">
              <p className="text-xs font-extrabold text-amber-900">
                {tr(
                  lang,
                  'المواد المعنية بالامتحان الاستدراكي (المعدل السنوي < 5.00):',
                  'Matières concernées par le rattrapage (< 5.00) :',
                  'Remedial Exam Subjects (Annual < 5.00):'
                )}
              </p>
              <div className="flex flex-wrap gap-2">
                {outcome.remedialSubjects.map((s) => (
                  <span
                    key={s.subjectId}
                    className="px-2.5 py-1 rounded-xl bg-white border border-amber-300 text-xs font-bold text-amber-900 tabular-nums"
                  >
                    {lang === 'ar' ? s.nameAr : lang === 'en' ? s.nameEn : s.nameFr}: {s.oldAnnual.toFixed(2)}/10
                    {s.remedialScore !== undefined && ` → ${s.finalAnnual.toFixed(2)}/10`}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 5AP Term 3 Dedicated Competency Assessment Section */}
          {record.level === '5ap' && isTerm3 && record.competency5ap && (
            <div className="rounded-2xl bg-gradient-to-r from-[#1E3A8A]/8 to-[#0D9488]/12 border-2 border-[#0D9488]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1E3A8A]">
                  <CheckCircle2 className="w-4 h-4 text-[#0D9488]" />
                  {tr(
                    lang,
                    'كشف تقييم المكتسبات نهاية السنة (5AP)',
                    'Attestation d’évaluation des acquis (5AP)',
                    'End-of-Year Competency Assessment (5AP)'
                  )}
                </span>
                <p className="text-xs text-slate-700">
                  {record.competency5ap.noteAr ||
                    tr(
                      lang,
                      'تقييم رسمي للمكتسبات الأساسية لنهاية مرحلة التعليم الابتدائي.',
                      'Évaluation officielle des acquis de fin de cycle primaire.',
                      'Official end-of-primary competency assessment.'
                    )}
                </p>
              </div>
              <div className="text-end shrink-0">
                <span className="inline-block px-3 py-1 rounded-full bg-[#0D9488] text-white text-xs font-extrabold">
                  {tr(
                    lang,
                    record.competency5ap.statusAr,
                    record.competency5ap.statusFr,
                    record.competency5ap.statusEn
                  )}
                </span>
                <p className="text-[11px] font-bold text-slate-600 mt-1 tabular-nums">
                  {record.competency5ap.masteredCount} / {record.competency5ap.totalCount}{' '}
                  {tr(lang, 'مواد متمكّن منها', 'domaines maîtrisés', 'domains mastered')}
                </p>
              </div>
            </div>
          )}

          {/* Assigned Teachers & Official A4 Signatures */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#1E3A8A]">
              <Users className="w-3.5 h-3.5" />
              <span>
                {tr(
                  lang,
                  'الفريق التربوي المكلّف بالقسم والتأشيرات',
                  'Équipe pédagogique & Signatures',
                  'Assigned Teachers & Signatures'
                )}
              </span>
            </div>
            <div
              className={`grid grid-cols-1 gap-3 text-xs ${
                hasForeignLangTeacher ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
              }`}
            >
              <div className="rounded-xl bg-white border border-slate-200/80 p-3 space-y-1">
                <p className="text-[10px] font-bold text-slate-500">
                  {tr(lang, 'أستاذ(ة) اللغة العربية', 'Enseignant(e) Arabe', 'Arabic Teacher')}
                </p>
                <p className="font-extrabold text-slate-900">{arabicTeacherDisplay}</p>
                <div className="pt-4 border-b border-dashed border-slate-300" />
              </div>

              <div className="rounded-xl bg-white border border-slate-200/80 p-3 space-y-1">
                <p className="text-[10px] font-bold text-slate-500">
                  {tr(
                    lang,
                    'أستاذ(ة) التربية البدنية والرياضية',
                    'Enseignant(e) EPS (Sport)',
                    'Physical Education Teacher'
                  )}
                </p>
                <p className="font-extrabold text-slate-900">{peTeacherDisplay}</p>
                <div className="pt-4 border-b border-dashed border-slate-300" />
              </div>

              {hasForeignLangTeacher && (
                <div className="rounded-xl bg-white border border-slate-200/80 p-3 space-y-1">
                  <p className="text-[10px] font-bold text-slate-500">
                    {tr(
                      lang,
                      'أستاذ(ة) الفرنسية / الإنجليزية',
                      'Enseignant(e) Français / Anglais',
                      'French / English Teacher'
                    )}
                  </p>
                  <p className="font-extrabold text-slate-900">{foreignTeacherDisplay}</p>
                  <div className="pt-4 border-b border-dashed border-slate-300" />
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1 text-[11px] font-bold text-slate-600">
              <div className="text-start">
                <span>{tr(lang, 'توقيع ولي الأمر:', 'Signature du parent :', 'Parent Signature:')}</span>
                <span className="inline-block w-24 border-b border-slate-300 ms-2" />
              </div>
              <div className="text-end">
                <span>{tr(lang, 'ختم وتأشيرة المدير(ة):', 'Cachet de la direction :', 'Principal Stamp:')}</span>
                <span className="inline-block w-24 border-b border-slate-300 ms-2" />
              </div>
            </div>
          </div>

          {/* Print / Close Actions */}
          <div className="flex items-center gap-2.5 pt-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 h-11 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-bold inline-flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>{tr(lang, 'طباعة الكشف الرسمي (A4)', 'Imprimer le bulletin (A4)', 'Print Official Card (A4)')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {tr(lang, 'إغلاق', 'Fermer', 'Close')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
