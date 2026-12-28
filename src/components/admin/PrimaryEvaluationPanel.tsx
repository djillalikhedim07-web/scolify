import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Printer,
  Send,
  ShieldOff,
  X,
} from 'lucide-react';
import type {
  Language,
  MasteryGrade,
  PrimaryLevelCode,
  PrimaryStudentEval,
  School,
  Student,
  TermKey,
} from '../../types';
import { tr } from '../../i18n';
import {
  buildEmptyPrimaryEval,
  computePrimaryAnnualOutcome,
  computePrimaryTermResult,
  DECISION_META,
  getPrimarySubjectBreakdown,
  getPrimarySubjectRuleHint,
  getSubjectsForLevel,
  MASTERY_META,
  PRIMARY_LEVEL_LIST,
  PRIMARY_LEVEL_META,
  round2,
} from '../../data/algerianPrimaryRules';
import { TERM_META } from '../../utils/pedagogy';
import { PrimaryReportCardModal } from './PrimaryReportCardModal';

interface PrimaryEvaluationPanelProps {
  school: School;
  students: Student[];
  primaryEvals: Record<string, PrimaryStudentEval>;
  tamazightEnabled: boolean;
  onToggleTamazight: () => void;
  lang: Language;
  onUpdateEval: (studentId: string, updater: (prev: PrimaryStudentEval) => PrimaryStudentEval) => void;
  onPublishLevelResults: (level: PrimaryLevelCode, term: TermKey) => void;
  onSaveRemedialResults: (student: Student, scores: Record<string, number>) => void;
}

export const PrimaryEvaluationPanel: React.FC<PrimaryEvaluationPanelProps> = ({
  school,
  students,
  primaryEvals,
  tamazightEnabled,
  onToggleTamazight,
  lang,
  onUpdateEval,
  onPublishLevelResults,
  onSaveRemedialResults,
}) => {
  const [selectedLevel, setSelectedLevel] = useState<PrimaryLevelCode>('3ap');
  const [selectedTerm, setSelectedTerm] = useState<TermKey>('t3');
  const [previewStudent, setPreviewStudent] = useState<Student | null>(null);
  const [remedialStudent, setRemedialStudent] = useState<Student | null>(null);
  const [remedialDraft, setRemedialDraft] = useState<Record<string, string>>({});

  const getEval = (st: Student): PrimaryStudentEval =>
    primaryEvals[st.id] ?? buildEmptyPrimaryEval(st, selectedLevel);

  const levelStudents = useMemo(() => {
    return students.filter((st) => getEval(st).level === selectedLevel);
  }, [students, primaryEvals, selectedLevel]);

  const activeSubjects = useMemo(
    () => getSubjectsForLevel(selectedLevel, selectedTerm, tamazightEnabled),
    [selectedLevel, selectedTerm, tamazightEnabled]
  );

  const numericDenominator = useMemo(() => {
    if (selectedLevel === '1ap') return 0;
    return activeSubjects.filter((s) => !s.isDescriptiveOnly).length;
  }, [activeSubjects, selectedLevel]);

  const summaryStats = useMemo(() => {
    let promoted = 0;
    let remedial = 0;
    let retained = 0;
    let sumAvg = 0;
    let countAvg = 0;

    levelStudents.forEach((st) => {
      const rec = getEval(st);
      const out = computePrimaryAnnualOutcome(rec.level, rec, tamazightEnabled);
      if (out.finalDecision === 'promoted' || out.finalDecision === 'promoted_after_remedial') {
        promoted += 1;
      } else if (out.finalDecision === 'remedial') {
        remedial += 1;
      } else if (out.finalDecision === 'retained') {
        retained += 1;
      }
      const trRes = computePrimaryTermResult(rec.level, selectedTerm, rec, tamazightEnabled);
      if (trRes.average !== null) {
        sumAvg += trRes.average;
        countAvg += 1;
      }
    });

    return {
      promoted,
      remedial,
      retained,
      classAverage: countAvg > 0 ? (sumAvg / countAvg).toFixed(2) : null,
    };
  }, [levelStudents, primaryEvals, selectedTerm, tamazightEnabled]);

  const openRemedialModal = (st: Student) => {
    const rec = getEval(st);
    const outcome = computePrimaryAnnualOutcome(rec.level, rec, tamazightEnabled);
    const init: Record<string, string> = {};
    outcome.remedialSubjects.forEach((s) => {
      init[s.subjectId] =
        rec.remedialScores[s.subjectId] !== undefined
          ? String(rec.remedialScores[s.subjectId])
          : '';
    });
    setRemedialDraft(init);
    setRemedialStudent(st);
  };

  const handleSaveRemedial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remedialStudent) return;
    const numericScores: Record<string, number> = {};
    Object.entries(remedialDraft).forEach(([k, v]) => {
      const parsed = Number(v);
      if (v.trim() !== '' && Number.isFinite(parsed)) {
        numericScores[k] = Math.max(0, Math.min(10, parsed));
      }
    });
    onSaveRemedialResults(remedialStudent, numericScores);
    setRemedialStudent(null);
  };

  const remedialModalData = useMemo(() => {
    if (!remedialStudent) return null;
    const rec = getEval(remedialStudent);
    const out = computePrimaryAnnualOutcome(rec.level, rec, tamazightEnabled);
    // Live preview of Math.max(oldAnnual, remedialScore)
    const previewSubjects = out.remedialSubjects.map((s) => {
      const raw = remedialDraft[s.subjectId];
      const num = raw !== undefined && raw.trim() !== '' ? Number(raw) : NaN;
      const entered = Number.isFinite(num) ? Math.max(0, Math.min(10, num)) : undefined;
      const nextFinal = entered !== undefined ? Math.max(s.oldAnnual, entered) : s.oldAnnual;
      return { ...s, entered, nextFinal };
    });
    const allWithPreview = out.allSubjectAnnuals.map((s) => {
      const matched = previewSubjects.find((p) => p.subjectId === s.subjectId);
      return matched ? matched.nextFinal : s.oldAnnual;
    });
    const previewAvg =
      allWithPreview.length > 0
        ? allWithPreview.reduce((a, b) => a + b, 0) / allWithPreview.length
        : 0;

    return { rec, out, previewSubjects, previewAvg };
  }, [remedialStudent, remedialDraft, primaryEvals, tamazightEnabled]);

  const levelMeta = PRIMARY_LEVEL_META[selectedLevel];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Official Controls */}
      <div className="rounded-3xl card-surface p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-2xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-5.5 h-5.5" />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                {tr(
                  lang,
                  'التقويم الرسمي للطور الابتدائي الجزائري (1AP – 5AP)',
                  'Évaluation officielle Primaire Algérie (1AP – 5AP)',
                  'Official Algerian Primary Grading (1AP – 5AP)'
                )}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {levelMeta.baseSubjectCountText} ·{' '}
                {tr(
                  lang,
                  'عتبة الانتقال: 5.00/10 | الاستدراك (2AP–4AP): 4.50 إلى 4.99',
                  'Seuil d’admission : 5.00/10 | Rattrapage (2AP–4AP) : 4.50–4.99',
                  'Promotion: 5.00/10 | Remedial (2AP–4AP): 4.50–4.99'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(selectedLevel === '4ap' || selectedLevel === '5ap') && (
              <button
                type="button"
                onClick={onToggleTamazight}
                className={`h-10 px-3.5 rounded-xl border text-xs font-extrabold transition-colors ${
                  tamazightEnabled
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                {tamazightEnabled
                  ? tr(lang, 'الأمازيغية: مفعّلة (12 مادة)', 'Tamazight : Activé (12)', 'Tamazight: ON (12)')
                  : tr(lang, 'الأمازيغية: غير مفعّلة (11 مادة)', 'Tamazight : Non (11)', 'Tamazight: OFF (11)')}
              </button>
            )}
            <button
              type="button"
              onClick={() => onPublishLevelResults(selectedLevel, selectedTerm)}
              className="h-10 px-4 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {tr(
                  lang,
                  'نشر النتائج وإشعار الأولياء',
                  'Publier & Notifier les parents',
                  'Publish & Notify Parents'
                )}
              </span>
            </button>
          </div>
        </div>

        {/* Level Selector Pills (1AP - 5AP) & Trimester Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {PRIMARY_LEVEL_LIST.map((lvl) => {
              const active = selectedLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSelectedLevel(lvl)}
                  className={`h-9 px-3.5 rounded-xl text-xs font-extrabold transition-all ${
                    active
                      ? 'bg-[#1E3A8A] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tr(lang, PRIMARY_LEVEL_META[lvl].shortAr, PRIMARY_LEVEL_META[lvl].shortFr, lvl.toUpperCase())}
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80">
            {(['t1', 't2', 't3'] as TermKey[]).map((tKey) => {
              const active = selectedTerm === tKey;
              return (
                <button
                  key={tKey}
                  type="button"
                  onClick={() => setSelectedTerm(tKey)}
                  className={`h-8 px-3 rounded-lg text-xs font-extrabold transition-colors ${
                    active ? 'bg-[#0D9488] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tr(lang, TERM_META[tKey].ar, TERM_META[tKey].fr, TERM_META[tKey].en)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl card-surface p-4">
          <p className="text-[11px] font-bold text-slate-500">
            {tr(lang, 'القاسم المعتمد (المواد)', 'Diviseur actif', 'Active Subjects')}
          </p>
          <p className="text-2xl font-extrabold text-[#1E3A8A] mt-1 tabular-nums">
            {selectedLevel === '1ap'
              ? tr(lang, '6 (تملّك)', '6 (A-D)', '6 (Mastery)')
              : numericDenominator}
          </p>
        </div>
        <div className="rounded-2xl card-surface p-4">
          <p className="text-[11px] font-bold text-slate-500">
            {tr(lang, 'معدل القسم الفصلي', 'Moyenne de classe', 'Class Average')}
          </p>
          <p className="text-2xl font-extrabold text-[#0F766E] mt-1 tabular-nums">
            {selectedLevel === '1ap'
              ? tr(lang, 'بدون معدل', 'Sans moy.', 'N/A')
              : `${summaryStats.classAverage ?? '0.00'}/10`}
          </p>
        </div>
        <div className="rounded-2xl card-surface p-4">
          <p className="text-[11px] font-bold text-slate-500">
            {tr(lang, 'ينتقلون / ناجحون', 'Admis', 'Promoted')}
          </p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
            {summaryStats.promoted}
          </p>
        </div>
        <div className="rounded-2xl card-surface p-4">
          <p className="text-[11px] font-bold text-slate-500">
            {tr(lang, 'استدراك / إعادة', 'Rattrapage / Red.', 'Remedial / Retain')}
          </p>
          <p className="text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">
            {summaryStats.remedial} / <span className="text-red-600">{summaryStats.retained}</span>
          </p>
        </div>
      </div>

      {/* Official Calculation Rules Legend (2AP–5AP) */}
      {selectedLevel !== '1ap' && (
        <div className="rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-bold text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1E3A8A]" />
            {tr(
              lang,
              'اللغات والرياضيات: (تقويم مستمر + اختبار) ÷ 2',
              'Langues & Maths : (CC + Exam) ÷ 2',
              'Languages & Math: (CA + Exam) ÷ 2'
            )}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0D9488]" />
            {tr(
              lang,
              '5 مواد معرفية (إسلامية، مدنية، تاريخ، جغرافيا، علمية): نقطة الاختبار فقط — بدون تقويم مستمر (معدل المادة = الاختبار)',
              '5 matières (Islam., Civ., Hist., Géo., Sci.) : Examen seul sans CC (Moyenne = Examen)',
              '5 Core Subjects (Islamic, Civic, Hist., Geo., Sci.): Exam only, no CA (Avg = Exam)'
            )}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            {tr(
              lang,
              'مواد الإيقاظ (تشكيلية، موسيقى، بدنية): تقويم مستمر مباشر فقط (بدون اختبار)',
              'Éveil (Art, Musique, EPS) : CC direct seul (sans examen)',
              'Awakening (Art, Music, PE): Direct CA only (no exam)'
            )}
          </span>
        </div>
      )}

      {/* Special Notice Banner for 3AP Term 1 or 5AP Term 3 */}
      {selectedLevel === '3ap' && selectedTerm === 't1' && (
        <div className="rounded-2xl bg-indigo-50 border border-indigo-200 px-4 py-3 text-xs font-bold text-[#1E3A8A] flex items-center gap-2">
          <Award className="w-4 h-4 shrink-0" />
          <span>
            {tr(
              lang,
              'قاعدة 3AP الفصل الأول: القاسم = 8 مواد رقمية (/10)، واللغة الإنجليزية تقييم وصفي فقط ولا تُحسب ضمن المعدل الرقمي.',
              'Règle 3AP T1 : Diviseur = 8 matières (/10). L’anglais est évalué de façon descriptive uniquement.',
              '3AP Term 1 Rule: Denominator = 8 numeric subjects (/10). English is descriptive-only in Term 1.'
            )}
          </span>
        </div>
      )}
      {selectedLevel === '5ap' && selectedTerm === 't3' && (
        <div className="rounded-2xl bg-teal-50 border border-teal-200 px-4 py-3 text-xs font-bold text-[#0F766E] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            {tr(
              lang,
              'قاعدة 5AP الفصل الثالث: يُدرج كشف تقييم المكتسبات نهاية السنة تلقائياً في الكشف الرسمي للتلميذ.',
              'Règle 5AP T3 : L’attestation d’évaluation des acquis est incluse automatiquement dans le bulletin.',
              '5AP Term 3 Rule: End-of-Year Competency Assessment badge is included on every report card.'
            )}
          </span>
        </div>
      )}

      {/* Interactive Student Evaluation Table */}
      <div className="rounded-3xl card-surface overflow-hidden">
        {levelStudents.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            {tr(
              lang,
              'لا يوجد تلاميذ مسجلون في هذا المستوى حالياً. يمكنك تغيير مستوى أي تلميذ من القائمة.',
              'Aucun élève dans ce niveau pour le moment.',
              'No students assigned to this level yet.'
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-700 font-extrabold">
                  <th className="py-3 px-4 text-start min-w-[160px] sticky start-0 bg-slate-50/95 z-10">
                    {tr(lang, 'التلميذ(ة)', 'Élève', 'Student')}
                  </th>
                  {activeSubjects.map((s) => (
                    <th key={s.id} className="py-3 px-2 text-center min-w-[116px]">
                      <div className="leading-tight space-y-0.5">
                        <span className="block">
                          {lang === 'ar' ? s.displayNameAr : lang === 'en' ? s.nameEn : s.nameFr}
                        </span>
                        {selectedLevel !== '1ap' && (
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold ${
                              s.assessmentMode === 'exam_only'
                                ? 'bg-teal-100 text-[#0F766E]'
                                : s.assessmentMode === 'ca_only'
                                ? 'bg-amber-100 text-amber-800'
                                : s.assessmentMode === 'descriptive_only'
                                ? 'bg-indigo-100 text-[#1E3A8A]'
                                : 'bg-blue-100 text-[#1E3A8A]'
                            }`}
                          >
                            {getPrimarySubjectRuleHint(s.assessmentMode, s.id, lang)}
                          </span>
                        )}
                      </div>
                    </th>
                  ))}
                  {selectedLevel === '1ap' ? (
                    <>
                      <th className="py-3 px-2.5 text-center min-w-[90px]">
                        {tr(lang, 'غياب (س)', 'Abs. (h)', 'Abs (hrs)')}
                      </th>
                      <th className="py-3 px-3 text-start min-w-[170px]">
                        {tr(lang, 'الملاحظة العامة', 'Remarque', 'Remark')}
                      </th>
                    </>
                  ) : (
                    <>
                      <th className="py-3 px-3 text-center min-w-[92px] bg-blue-50/60">
                        {tr(lang, `معدل ${TERM_META[selectedTerm].shortAr}`, `Moy. ${TERM_META[selectedTerm].shortFr}`, 'Term Avg')}
                      </th>
                      {selectedTerm === 't3' && (
                        <th className="py-3 px-3 text-center min-w-[155px] bg-emerald-50/60">
                          {tr(lang, 'المعدل السنوي والقرار', 'Annuel & Décision', 'Annual & Decision')}
                        </th>
                      )}
                    </>
                  )}
                  <th className="py-3 px-3 text-center min-w-[130px]">
                    {tr(lang, 'إجراءات', 'Actions', 'Actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {levelStudents.map((st) => {
                  const rec = getEval(st);
                  const termRes = computePrimaryTermResult(rec.level, selectedTerm, rec, tamazightEnabled);
                  const outcome = computePrimaryAnnualOutcome(rec.level, rec, tamazightEnabled);
                  const decInfo = DECISION_META[outcome.finalDecision];

                  return (
                    <tr key={st.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 font-extrabold text-slate-900 sticky start-0 bg-white z-10">
                        {lang === 'ar' ? st.fullNameAr : st.fullNameFr}
                      </td>

                      {activeSubjects.map((s) => {
                        const isExempt = rec.exemptSubjectIds.includes(s.id);
                        const breakdown = getPrimarySubjectBreakdown(
                          rec.level,
                          selectedTerm,
                          rec,
                          s.id
                        );
                        const updateCa = (val: number) => {
                          const clamped = Math.max(0, Math.min(10, val));
                          onUpdateEval(st.id, (prev) => {
                            const prevTermCa = prev.caScoresByTerm?.[selectedTerm] ?? {};
                            const prevTermExam = prev.examScoresByTerm?.[selectedTerm] ?? {};
                            const nextCa = round2(clamped);
                            const mode = s.assessmentMode;
                            const nextAvg =
                              mode === 'ca_only'
                                ? nextCa
                                : round2((nextCa + (prevTermExam[s.id] ?? breakdown.examScore ?? 0)) / 2);
                            return {
                              ...prev,
                              caScoresByTerm: {
                                t1: prev.caScoresByTerm?.t1 ?? {},
                                t2: prev.caScoresByTerm?.t2 ?? {},
                                t3: prev.caScoresByTerm?.t3 ?? {},
                                [selectedTerm]: { ...prevTermCa, [s.id]: nextCa },
                              },
                              scoresByTerm: {
                                ...prev.scoresByTerm,
                                [selectedTerm]: {
                                  ...prev.scoresByTerm[selectedTerm],
                                  [s.id]: nextAvg,
                                },
                              },
                            };
                          });
                        };
                        const updateExam = (val: number) => {
                          const clamped = Math.max(0, Math.min(10, val));
                          onUpdateEval(st.id, (prev) => {
                            const prevTermCa = prev.caScoresByTerm?.[selectedTerm] ?? {};
                            const prevTermExam = prev.examScoresByTerm?.[selectedTerm] ?? {};
                            const nextExam = round2(clamped);
                            const mode = s.assessmentMode;
                            // 5 Core Knowledge Subjects: Exam IS directly the Subject Average (NO / 2)
                            const nextAvg =
                              mode === 'exam_only'
                                ? nextExam
                                : round2(((prevTermCa[s.id] ?? breakdown.caScore ?? 0) + nextExam) / 2);
                            return {
                              ...prev,
                              examScoresByTerm: {
                                t1: prev.examScoresByTerm?.t1 ?? {},
                                t2: prev.examScoresByTerm?.t2 ?? {},
                                t3: prev.examScoresByTerm?.t3 ?? {},
                                [selectedTerm]: { ...prevTermExam, [s.id]: nextExam },
                              },
                              scoresByTerm: {
                                ...prev.scoresByTerm,
                                [selectedTerm]: {
                                  ...prev.scoresByTerm[selectedTerm],
                                  [s.id]: nextAvg,
                                },
                              },
                            };
                          });
                        };

                        return (
                          <td key={s.id} className="py-2 px-1.5 text-center align-middle">
                            {isExempt ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateEval(st.id, (prev) => ({
                                    ...prev,
                                    exemptSubjectIds: prev.exemptSubjectIds.filter((id) => id !== s.id),
                                  }))
                                }
                                title={tr(lang, 'إلغاء الإعفاء', 'Annuler dispense', 'Remove exempt')}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-100 text-amber-900 text-[10px] font-bold"
                              >
                                <ShieldOff className="w-3 h-3" />
                                {tr(lang, 'مُعفى', 'Disp.', 'Exempt')}
                              </button>
                            ) : selectedLevel === '1ap' ? (
                              <select
                                value={rec.masteryByTerm[selectedTerm]?.[s.id] ?? 'أ'}
                                onChange={(e) => {
                                  const next = e.target.value as MasteryGrade;
                                  onUpdateEval(st.id, (prev) => ({
                                    ...prev,
                                    masteryByTerm: {
                                      ...prev.masteryByTerm,
                                      [selectedTerm]: {
                                        ...prev.masteryByTerm[selectedTerm],
                                        [s.id]: next,
                                      },
                                    },
                                  }));
                                }}
                                className={`h-8 w-14 rounded-lg border text-center font-extrabold text-xs outline-none ${MASTERY_META[rec.masteryByTerm[selectedTerm]?.[s.id] ?? 'أ'].badgeClass}`}
                              >
                                {(['أ', 'ب', 'ج', 'د'] as MasteryGrade[]).map((g) => (
                                  <option key={g} value={g}>
                                    {g}
                                  </option>
                                ))}
                              </select>
                            ) : s.isDescriptiveOnly ? (
                              <input
                                value={rec.englishT1Remark ?? ''}
                                onChange={(e) =>
                                  onUpdateEval(st.id, (prev) => ({
                                    ...prev,
                                    englishT1Remark: e.target.value,
                                  }))
                                }
                                placeholder={tr(lang, 'ملاحظة وصفية...', 'Remarque...', 'Remark...')}
                                className="w-28 h-8 px-2 rounded-lg border border-indigo-200 bg-indigo-50/40 text-[10px] text-slate-800 outline-none focus:bg-white focus:border-[#1E3A8A]"
                              />
                            ) : s.assessmentMode === 'exam_only' ? (
                              /* 5 Core Knowledge Subjects: NO Continuous Assessment — single Exam input ONLY */
                              <div className="inline-flex flex-col items-center gap-1 min-w-[92px]">
                                <span
                                  className="text-[9px] font-bold text-slate-400"
                                  title={tr(lang, 'لا يوجد تقويم مستمر', 'Sans CC', 'No CA')}
                                >
                                  {tr(lang, 'التقويم: —', 'CC : —', 'CA: —')}
                                </span>
                                <label className="flex items-center gap-1 text-[9px] font-bold text-[#0F766E]">
                                  <span>{tr(lang, 'اختبار', 'Exam', 'Exam')}</span>
                                  <input
                                    type="number"
                                    step="0.25"
                                    min={0}
                                    max={10}
                                    value={breakdown.examScore ?? 0}
                                    onChange={(e) => updateExam(Number(e.target.value) || 0)}
                                    aria-label={`${s.displayNameAr} - ${tr(lang, 'نقطة الاختبار', 'Note examen', 'Exam score')}`}
                                    className={`w-14 h-7 px-1 rounded-lg border text-center text-[11px] font-extrabold tabular-nums outline-none focus:border-[#0D9488] ${
                                      (breakdown.examScore ?? 0) < 5
                                        ? 'border-red-300 bg-red-50 text-red-700'
                                        : 'border-teal-300 bg-teal-50/60 text-slate-900'
                                    }`}
                                  />
                                </label>
                                <span
                                  className={`text-[10px] font-extrabold tabular-nums ${
                                    (breakdown.subjectAverage ?? 0) < 5 ? 'text-red-600' : 'text-[#0F766E]'
                                  }`}
                                >
                                  {tr(lang, 'المعدل:', 'Moy:', 'Avg:')} {(breakdown.subjectAverage ?? 0).toFixed(2)}
                                </span>
                              </div>
                            ) : s.assessmentMode === 'ca_only' ? (
                              /* Awakening Subjects: Direct Continuous Assessment ONLY — NO Exam */
                              <div className="inline-flex flex-col items-center gap-1 min-w-[92px]">
                                <label className="flex items-center gap-1 text-[9px] font-bold text-amber-800">
                                  <span>{tr(lang, 'تقويم', 'CC', 'CA')}</span>
                                  <input
                                    type="number"
                                    step="0.25"
                                    min={0}
                                    max={10}
                                    value={breakdown.caScore ?? 0}
                                    onChange={(e) => updateCa(Number(e.target.value) || 0)}
                                    aria-label={`${s.displayNameAr} - ${tr(lang, 'التقويم المستمر', 'CC', 'CA')}`}
                                    className={`w-14 h-7 px-1 rounded-lg border text-center text-[11px] font-extrabold tabular-nums outline-none focus:border-amber-500 ${
                                      (breakdown.caScore ?? 0) < 5
                                        ? 'border-red-300 bg-red-50 text-red-700'
                                        : 'border-amber-300 bg-amber-50/60 text-slate-900'
                                    }`}
                                  />
                                </label>
                                <span className="text-[9px] font-bold text-slate-400">
                                  {tr(lang, 'الاختبار: —', 'Exam : —', 'Exam: —')}
                                </span>
                                <span
                                  className={`text-[10px] font-extrabold tabular-nums ${
                                    (breakdown.subjectAverage ?? 0) < 5 ? 'text-red-600' : 'text-amber-800'
                                  }`}
                                >
                                  {tr(lang, 'المعدل:', 'Moy:', 'Avg:')} {(breakdown.subjectAverage ?? 0).toFixed(2)}
                                </span>
                              </div>
                            ) : (
                              /* Languages & Mathematics: (CA + Exam) / 2 */
                              <div className="inline-flex flex-col items-center gap-1 min-w-[100px]">
                                <label className="flex items-center gap-1 text-[9px] font-bold text-slate-600">
                                  <span className="w-7 text-start">{tr(lang, 'تقويم', 'CC', 'CA')}</span>
                                  <input
                                    type="number"
                                    step="0.25"
                                    min={0}
                                    max={10}
                                    value={breakdown.caScore ?? 0}
                                    onChange={(e) => updateCa(Number(e.target.value) || 0)}
                                    aria-label={`${s.displayNameAr} - ${tr(lang, 'التقويم المستمر', 'CC', 'CA')}`}
                                    className="w-14 h-6.5 px-1 rounded-md border border-slate-200 bg-slate-50 text-center text-[11px] font-bold tabular-nums outline-none focus:border-[#1E3A8A] focus:bg-white"
                                  />
                                </label>
                                <label className="flex items-center gap-1 text-[9px] font-bold text-slate-600">
                                  <span className="w-7 text-start">{tr(lang, 'اختبار', 'Exam', 'Exam')}</span>
                                  <input
                                    type="number"
                                    step="0.25"
                                    min={0}
                                    max={10}
                                    value={breakdown.examScore ?? 0}
                                    onChange={(e) => updateExam(Number(e.target.value) || 0)}
                                    aria-label={`${s.displayNameAr} - ${tr(lang, 'نقطة الاختبار', 'Note examen', 'Exam score')}`}
                                    className="w-14 h-6.5 px-1 rounded-md border border-blue-200 bg-blue-50/50 text-center text-[11px] font-bold tabular-nums outline-none focus:border-[#1E3A8A] focus:bg-white"
                                  />
                                </label>
                                <span
                                  className={`text-[10px] font-extrabold tabular-nums ${
                                    (breakdown.subjectAverage ?? 0) < 5 ? 'text-red-600' : 'text-[#1E3A8A]'
                                  }`}
                                >
                                  {tr(lang, 'المعدل:', 'Moy:', 'Avg:')} {(breakdown.subjectAverage ?? 0).toFixed(2)}
                                </span>
                              </div>
                            )}
                          </td>
                        );
                      })}

                      {selectedLevel === '1ap' ? (
                        <>
                          <td className="py-2.5 px-2 text-center">
                            <input
                              type="number"
                              min={0}
                              value={rec.absenceHoursByTerm[selectedTerm] ?? 0}
                              onChange={(e) =>
                                onUpdateEval(st.id, (prev) => ({
                                  ...prev,
                                  absenceHoursByTerm: {
                                    ...prev.absenceHoursByTerm,
                                    [selectedTerm]: Math.max(0, Number(e.target.value) || 0),
                                  },
                                }))
                              }
                              className="w-16 h-8 px-2 rounded-lg border border-slate-200 bg-slate-50 text-center font-bold tabular-nums"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              value={rec.generalRemarkByTerm[selectedTerm] ?? ''}
                              onChange={(e) =>
                                onUpdateEval(st.id, (prev) => ({
                                  ...prev,
                                  generalRemarkByTerm: {
                                    ...prev.generalRemarkByTerm,
                                    [selectedTerm]: e.target.value,
                                  },
                                }))
                              }
                              className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] text-slate-800 outline-none focus:bg-white focus:border-[#0D9488]"
                            />
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="py-2.5 px-3 text-center bg-blue-50/40 tabular-nums">
                            <span
                              className={`text-sm font-extrabold ${
                                (termRes.average ?? 0) >= 5 ? 'text-[#1E3A8A]' : 'text-red-600'
                              }`}
                            >
                              {(termRes.average ?? 0).toFixed(2)}
                            </span>
                            <span className="block text-[9px] text-slate-500">/{termRes.denominator}</span>
                          </td>
                          {selectedTerm === 't3' && (
                            <td className="py-2.5 px-3 text-center bg-emerald-50/40 tabular-nums space-y-1">
                              <span className="block text-sm font-extrabold text-slate-900">
                                {(outcome.postRemedialAverage ?? outcome.annualAverage ?? 0).toFixed(2)}/10
                              </span>
                              <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-extrabold ${decInfo.badgeClass}`}>
                                {tr(lang, decInfo.ar, decInfo.fr, decInfo.en)}
                              </span>
                            </td>
                          )}
                        </>
                      )}

                      <td className="py-2.5 px-3 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewStudent(st)}
                            className="h-8 px-2.5 rounded-lg bg-[#1E3A8A] hover:bg-[#172554] text-white text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>{tr(lang, 'الكشف', 'Bulletin', 'Card')}</span>
                          </button>
                          {selectedTerm === 't3' && outcome.remedialEligible && (
                            <button
                              type="button"
                              onClick={() => openRemedialModal(st)}
                              className="h-8 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1"
                            >
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>{tr(lang, 'استدراك', 'Ratt.', 'Remedial')}</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Official Printable Primary Report Card Modal */}
      <PrimaryReportCardModal
        open={previewStudent !== null}
        onClose={() => setPreviewStudent(null)}
        student={previewStudent}
        school={school}
        record={previewStudent ? getEval(previewStudent) : null}
        term={selectedTerm}
        tamazightEnabled={tamazightEnabled}
        lang={lang}
      />

      {/* Remedial Score Entry & Recalculation Modal */}
      {remedialStudent && remedialModalData && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 no-print animate-fade-in"
          onClick={() => setRemedialStudent(null)}
        >
          <form
            onSubmit={handleSaveRemedial}
            className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-amber-500 to-orange-600 p-5 text-white flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold">
                  {tr(lang, 'حجز نقاط الامتحان الاستدراكي', 'Saisie des notes de rattrapage', 'Enter Remedial Exam Scores')}
                </h3>
                <p className="text-xs text-amber-50 mt-0.5">
                  {lang === 'ar' ? remedialStudent.fullNameAr : remedialStudent.fullNameFr} ·{' '}
                  {tr(lang, 'القاعدة: تُعتمد النقطة الأكبر فقط', 'Règle : max(ancienne, rattrapage)', 'Rule: max(old, remedial)')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRemedialStudent(null)}
                className="p-1.5 rounded-lg text-white/85 hover:bg-white/15"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between text-xs tabular-nums">
                <div>
                  <span className="text-slate-500 block">
                    {tr(lang, 'المعدل السنوي قبل الاستدراك', 'Moy. avant rattrapage', 'Pre-Remedial Avg')}
                  </span>
                  <span className="text-lg font-extrabold text-amber-700">
                    {(remedialModalData.out.annualAverage ?? 0).toFixed(2)} / 10
                  </span>
                </div>
                <div className="text-end">
                  <span className="text-slate-500 block">
                    {tr(lang, 'المعدل بعد الاستدراك (معاينة)', 'Moy. après rattrapage', 'Post-Remedial Preview')}
                  </span>
                  <span
                    className={`text-lg font-extrabold ${
                      remedialModalData.previewAvg >= 5 ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {remedialModalData.previewAvg.toFixed(2)} / 10
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 max-h-64 overflow-y-auto">
                {remedialModalData.previewSubjects.map((s) => (
                  <div
                    key={s.subjectId}
                    className="rounded-xl border border-amber-200 bg-amber-50/40 p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 truncate">
                        {lang === 'ar' ? s.nameAr : lang === 'en' ? s.nameEn : s.nameFr}
                      </p>
                      <p className="text-[11px] text-slate-600 tabular-nums">
                        {tr(lang, 'المعدل السنوي السابق:', 'Ancienne moy. :', 'Old annual:')}{' '}
                        <strong>{s.oldAnnual.toFixed(2)}</strong> →{' '}
                        <strong className="text-emerald-700">{s.nextFinal.toFixed(2)}/10</strong>
                      </p>
                    </div>
                    <input
                      type="number"
                      step="0.25"
                      min={0}
                      max={10}
                      placeholder="/10"
                      value={remedialDraft[s.subjectId] ?? ''}
                      onChange={(e) =>
                        setRemedialDraft((prev) => ({
                          ...prev,
                          [s.subjectId]: e.target.value,
                        }))
                      }
                      className="w-20 h-9 px-2.5 rounded-xl border border-amber-300 bg-white text-center text-sm font-extrabold tabular-nums outline-none focus:border-[#0D9488]"
                    />
                  </div>
                ))}
              </div>

              <div className="rounded-xl px-3.5 py-2.5 text-center text-xs font-extrabold border flex items-center justify-center gap-2">
                <span>
                  {remedialModalData.previewAvg >= 5
                    ? tr(lang, '✓ القرار النهائي: ينتقل بعد الاستدراك', '✓ Décision : Admis après rattrapage', '✓ Decision: Promoted after Remedial')
                    : tr(lang, '✕ القرار النهائي: يعيد السنة', '✕ Décision : Redouble l’année', '✕ Decision: Retained')}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setRemedialStudent(null)}
                  className="h-11 px-5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  {tr(lang, 'إلغاء', 'Annuler', 'Cancel')}
                </button>
                <button
                  type="submit"
                  className="flex-1 h-11 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs sm:text-sm font-extrabold"
                >
                  {tr(lang, 'حفظ وإشعار ولي الأمر بالقرار', 'Enregistrer & Notifier le parent', 'Save & Notify Parent')}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
