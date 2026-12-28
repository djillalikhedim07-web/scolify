import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Download,
  EyeOff,
  FileSpreadsheet,
  Printer,
  Send,
  ShieldOff,
  Upload,
  X,
} from 'lucide-react';
import type {
  ClassGroup,
  GradeSubmissionMeta,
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
  detectPrimaryLevelFromClass,
  generateSmart1APRemark,
  getPrimarySubjectBreakdown,
  getPrimarySubjectRuleHint,
  getSubjectsForLevel,
  MASTERY_META,
  PRIMARY_LEVEL_LIST,
  PRIMARY_LEVEL_META,
  getSubjectDomainsForLevel,
  round2,
} from '../../data/algerianPrimaryRules';
import { TERM_META } from '../../utils/pedagogy';
import { getSchoolStageScope } from '../../data/educationLevels';
import {
  applyImportedRowToEval,
  downloadPrimaryGradebookTemplate,
  exportPrimaryGradebookExcel,
  type GradebookExcelContext,
  type ParsedStudentImportRow,
} from '../../utils/primaryGradebookExcel';
import { PrimaryGradebookExcelModal } from './PrimaryGradebookExcelModal';
import { PrimaryReportCardModal } from './PrimaryReportCardModal';

interface PrimaryEvaluationPanelProps {
  school: School;
  students: Student[];
  classes?: ClassGroup[];
  fixedClassId?: string;
  mode?: 'admin' | 'teacher';
  primaryEvals: Record<string, PrimaryStudentEval>;
  submittedClasses?: Record<string, GradeSubmissionMeta>;
  tamazightEnabled: boolean;
  onToggleTamazight?: () => void;
  lang: Language;
  onUpdateEval: (studentId: string, updater: (prev: PrimaryStudentEval) => PrimaryStudentEval) => void;
  onToggleStudentPublish?: (studentId: string, term: TermKey) => void;
  onPublishLevelResults?: (levelOrClassId: PrimaryLevelCode | string, term: TermKey) => void;
  onSubmitForReview?: (classId: string, term: TermKey) => void;
  onSaveRemedialResults?: (student: Student, scores: Record<string, number>) => void;
  activeTerm?: TermKey;
  onChangeTerm?: (term: TermKey) => void;
}

export const PrimaryEvaluationPanel: React.FC<PrimaryEvaluationPanelProps> = ({
  school,
  students,
  classes = [],
  fixedClassId,
  mode = 'admin',
  primaryEvals,
  submittedClasses = {},
  tamazightEnabled,
  onToggleTamazight,
  lang,
  onUpdateEval,
  onToggleStudentPublish,
  onPublishLevelResults,
  onSubmitForReview,
  onSaveRemedialResults,
  activeTerm,
  onChangeTerm,
}) => {
  const fixedClass = fixedClassId
    ? classes.find((c) => c.id === fixedClassId)
    : undefined;
  const fixedLevel = fixedClass ? detectPrimaryLevelFromClass(fixedClass) : null;

  const [selectedLevelState, setSelectedLevelState] = useState<PrimaryLevelCode>('3ap');
  const [selectedTermState, setSelectedTermState] = useState<TermKey>('t1');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('all');
  const [previewStudent, setPreviewStudent] = useState<Student | null>(null);
  const [remedialStudent, setRemedialStudent] = useState<Student | null>(null);
  const [remedialDraft, setRemedialDraft] = useState<Record<string, string>>({});
  const [showDomains, setShowDomains] = useState<boolean>(true);
  const [excelImportOpen, setExcelImportOpen] = useState<boolean>(false);
  const [excelNotice, setExcelNotice] = useState<string | null>(null);

  const selectedLevel: PrimaryLevelCode = fixedLevel ?? selectedLevelState;
  const selectedTerm: TermKey = activeTerm ?? selectedTermState;
  const setSelectedTerm = (next: TermKey) => {
    if (onChangeTerm) onChangeTerm(next);
    else setSelectedTermState(next);
  };

  const levelClasses = useMemo(
    () => classes.filter((c) => detectPrimaryLevelFromClass(c) === selectedLevel),
    [classes, selectedLevel]
  );

  const effectiveClassFilter = useMemo(() => {
    if (fixedClassId) return fixedClassId;
    if (selectedClassFilter === 'all') return 'all';
    return levelClasses.some((c) => c.id === selectedClassFilter) ? selectedClassFilter : 'all';
  }, [fixedClassId, selectedClassFilter, levelClasses]);

  const targetClassForScope = useMemo(() => {
    if (fixedClass) return fixedClass;
    if (effectiveClassFilter !== 'all') {
      return levelClasses.find((c) => c.id === effectiveClassFilter);
    }
    return levelClasses.length === 1 ? levelClasses[0] : levelClasses[0];
  }, [fixedClass, effectiveClassFilter, levelClasses]);

  const scopeSubmissionMeta = targetClassForScope
    ? submittedClasses[`${targetClassForScope.id}:${selectedTerm}`]
    : undefined;

  const getEval = (st: Student): PrimaryStudentEval =>
    primaryEvals[st.id] ?? buildEmptyPrimaryEval(st, selectedLevel);

  const levelStudents = useMemo(() => {
    if (fixedClassId) {
      return students.filter((st) => st.classId === fixedClassId);
    }
    return students.filter((st) => {
      if (effectiveClassFilter !== 'all' && st.classId !== effectiveClassFilter) {
        return false;
      }
      const rec = primaryEvals[st.id];
      if (rec) return rec.level === selectedLevel;
      const cls = classes.find((c) => c.id === st.classId);
      const detected =
        detectPrimaryLevelFromClass(cls) ??
        detectPrimaryLevelFromClass({
          educationLevelAr: st.educationLevelAr,
          educationLevelFr: st.educationLevelFr,
        });
      return detected === selectedLevel;
    });
  }, [students, primaryEvals, selectedLevel, fixedClassId, effectiveClassFilter, classes]);

  const excelContext: GradebookExcelContext = useMemo(
    () => ({
      school,
      classGroup: targetClassForScope,
      level: selectedLevel,
      term: selectedTerm,
      students: levelStudents,
      primaryEvals,
      tamazightEnabled,
      lang,
    }),
    [school, targetClassForScope, selectedLevel, selectedTerm, levelStudents, primaryEvals, tamazightEnabled, lang]
  );

  const showExcelFeedback = (msg: string) => {
    setExcelNotice(msg);
    window.setTimeout(() => {
      setExcelNotice((curr) => (curr === msg ? null : curr));
    }, 5000);
  };

  const handleDownloadTemplate = () => {
    const fileName = downloadPrimaryGradebookTemplate(excelContext);
    showExcelFeedback(
      tr(
        lang,
        `تم تحميل نموذج الحجز المخصّص بنجاح: ${fileName}`,
        `Modèle téléchargé : ${fileName}`,
        `Template downloaded: ${fileName}`
      )
    );
  };

  const handleExportGradebook = () => {
    const fileName = exportPrimaryGradebookExcel(excelContext);
    showExcelFeedback(
      tr(
        lang,
        `تم تصدير كشف نقاط الفوج والمعدلات بنجاح: ${fileName}`,
        `Export Excel réussi : ${fileName}`,
        `Gradebook exported: ${fileName}`
      )
    );
  };

  const handleConfirmExcelImport = (rows: ParsedStudentImportRow[]) => {
    let importedStudents = 0;
    rows.forEach((row) => {
      if (!row.student) return;
      const st = row.student;
      onUpdateEval(st.id, (prev) =>
        applyImportedRowToEval(prev, row, selectedLevel, selectedTerm, tamazightEnabled)
      );
      importedStudents += 1;
    });
    showExcelFeedback(
      tr(
        lang,
        `تم استيراد نقاط ${importedStudents} تلميذ بنجاح وإعادة حساب الميادين والمعدلات تلقائياً.`,
        `${importedStudents} élève(s) importé(s) — moyennes et décisions recalculées automatiquement.`,
        `Imported grades for ${importedStudents} student(s) and recalculated all averages automatically.`
      )
    );
  };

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
    onSaveRemedialResults?.(remedialStudent, numericScores);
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
  const stageScope = getSchoolStageScope(school);

  if (stageScope === 'kindergarten_only') {
    return (
      <div className="rounded-3xl card-surface p-8 sm:p-10 text-center space-y-3 animate-fade-in">
        <span className="w-12 h-12 rounded-2xl bg-teal-50 text-[#0F766E] border border-teal-200 flex items-center justify-center mx-auto">
          <ClipboardCheck className="w-6 h-6" />
        </span>
        <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
          {tr(
            lang,
            'دفتر التعليم الابتدائي (1AP–5AP) غير مفعّل لهذه المؤسسة',
            'Cahier de notes Primaire désactivé pour cet établissement',
            'Primary Gradebook (1AP–5AP) is not enabled for this school'
          )}
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
          {tr(
            lang,
            'نطاق هذه المؤسسة مضبوط حالياً على "رياض الأطفال وما قبل التمدرس فقط". لتفعيل مستويات 1AP إلى 5AP، يمكن للمشرف العام تعديل "الأطوار التربوية المعتمدة" من لوحة إدارة المنصة.',
            'Cet établissement est configuré en mode « Crèche & Préscolaire uniquement ». Le Super Admin peut activer le Primaire depuis la gestion des écoles.',
            'This institution is currently scoped to Kindergarten & Preschool Only. The Super Admin can enable Primary levels from the institution settings.'
          )}
        </p>
      </div>
    );
  }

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
            {selectedLevel !== '1ap' && (
              <button
                type="button"
                onClick={() => setShowDomains((v) => !v)}
                className={`h-10 px-3.5 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors ${
                  showDomains
                    ? 'bg-indigo-50 border-indigo-200 text-[#1E3A8A]'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                {showDomains ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>{tr(lang, 'الميادين الفرعية', 'Domaines CC', 'Sub-domains')}</span>
              </button>
            )}
            {(selectedLevel === '4ap' || selectedLevel === '5ap') && onToggleTamazight && (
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

            {mode === 'teacher' ? (
              <button
                type="button"
                onClick={() => {
                  if (targetClassForScope) {
                    onSubmitForReview?.(targetClassForScope.id, selectedTerm);
                  }
                }}
                disabled={!targetClassForScope || levelStudents.length === 0}
                className="h-10 px-4 rounded-xl bg-[#1E3A8A] hover:bg-[#172554] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {tr(
                    lang,
                    'حفظ وإرسال للإدارة للمراجعة',
                    'Enregistrer & soumettre à la direction',
                    'Save & Submit to Admin'
                  )}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onPublishLevelResults?.(fixedClassId ?? selectedLevel, selectedTerm)
                }
                disabled={levelStudents.length === 0}
                className="h-10 px-4 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {tr(
                    lang,
                    'نشر جماعي لكامل الفوج / المستوى',
                    'Publier tout le groupe / niveau',
                    'Publish All for Class/Level'
                  )}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Submission Status Banner for Admin & Teacher */}
        {scopeSubmissionMeta && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              {mode === 'teacher'
                ? tr(
                    lang,
                    `تم إرسال نقاط ${TERM_META[selectedTerm].ar} للإدارة للمراجعة — في انتظار النشر للأولياء.`,
                    `Notes ${TERM_META[selectedTerm].shortFr} soumises à la direction — en attente de publication.`,
                    `${TERM_META[selectedTerm].en} grades submitted to admin — awaiting publication.`
                  )
                : tr(
                    lang,
                    `مُرسلة للمراجعة من طرف ${scopeSubmissionMeta.submittedByAr} (${TERM_META[selectedTerm].ar})`,
                    `Soumis pour révision par ${scopeSubmissionMeta.submittedByFr} (${TERM_META[selectedTerm].shortFr})`,
                    `Submitted for review by ${scopeSubmissionMeta.submittedByFr} (${TERM_META[selectedTerm].en})`
                  )}
            </span>
          </div>
        )}

        {/* Gradebook Excel Action Bar (Scoped to Selected Class, Level & Trimester) */}
        <div className="rounded-2xl bg-slate-50/90 border border-slate-200/90 p-3 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs font-extrabold text-slate-700">
            <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="block text-slate-900">
                {tr(
                  lang,
                  'أدوات Excel المخصّصة لدفتر الحجز',
                  'Outils Excel dynamiques du cahier de notes',
                  'Dynamic Gradebook Excel Tools'
                )}
              </span>
              <span className="block text-[10px] font-semibold text-slate-500">
                {targetClassForScope
                  ? lang === 'ar'
                    ? targetClassForScope.nameAr
                    : targetClassForScope.nameFr
                  : tr(lang, PRIMARY_LEVEL_META[selectedLevel].shortAr, PRIMARY_LEVEL_META[selectedLevel].shortFr, selectedLevel.toUpperCase())}{' '}
                · {tr(lang, TERM_META[selectedTerm].ar, TERM_META[selectedTerm].fr, TERM_META[selectedTerm].en)} ·{' '}
                {levelStudents.length} {tr(lang, 'تلميذ', 'élèves', 'students')}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              disabled={levelStudents.length === 0}
              className="h-9 px-3.5 rounded-xl bg-white border border-slate-300 hover:border-[#1E3A8A] hover:bg-blue-50/60 text-slate-800 hover:text-[#1E3A8A] text-[11px] font-extrabold inline-flex items-center gap-1.5 transition-colors disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {tr(
                  lang,
                  'تحميل نموذج الحجز Excel',
                  'Télécharger le modèle Excel',
                  'Download Excel Template'
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setExcelImportOpen(true)}
              disabled={levelStudents.length === 0}
              className="h-9 px-3.5 rounded-xl bg-[#1E3A8A] hover:bg-[#172554] text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-2xs transition-colors disabled:opacity-40"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>
                {tr(
                  lang,
                  'استيراد النقاط من Excel',
                  'Importer notes Excel',
                  'Import Grades from Excel'
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={handleExportGradebook}
              disabled={levelStudents.length === 0}
              className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-2xs transition-colors disabled:opacity-40"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>
                {tr(
                  lang,
                  'تصدير كشف الفوج Excel',
                  'Exporter le relevé Excel',
                  'Export Class Gradebook Excel'
                )}
              </span>
            </button>
          </div>
        </div>

        {excelNotice && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-bold text-emerald-900 animate-fade-in">
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="truncate">{excelNotice}</span>
            </span>
            <button
              type="button"
              onClick={() => setExcelNotice(null)}
              className="p-0.5 rounded hover:bg-emerald-100 text-emerald-700 shrink-0"
              aria-label={tr(lang, 'إغلاق', 'Fermer', 'Dismiss')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Level Selector Pills (1AP - 5AP), Optional Class Filter & Trimester Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          {!fixedClass ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {PRIMARY_LEVEL_LIST.map((lvl) => {
                const active = selectedLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      setSelectedLevelState(lvl);
                      setSelectedClassFilter('all');
                    }}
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

              {levelClasses.length > 1 && (
                <select
                  value={effectiveClassFilter}
                  onChange={(e) => setSelectedClassFilter(e.target.value)}
                  className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none focus:border-[#1E3A8A]"
                  aria-label={tr(lang, 'تصفية حسب الفوج', 'Filtrer par groupe', 'Filter by class')}
                >
                  <option value="all">
                    {tr(lang, 'كل الأفواج', 'Tous les groupes', 'All classes')}
                  </option>
                  {levelClasses.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {lang === 'ar' ? cls.nameAr : cls.nameFr}
                    </option>
                  ))}
                </select>
              )}
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#1E3A8A]">
              <span className="px-3 py-1 rounded-xl bg-[#1E3A8A]/10">
                {lang === 'ar' ? fixedClass.nameAr : fixedClass.nameFr}
              </span>
              <span className="text-slate-500 font-semibold">
                {tr(lang, 'حجز نقاط الأستاذ (لا يُنشر إلا بعد موافقة الإدارة)', 'Saisie enseignant (validation direction requise)', 'Teacher entry (Admin publishes)')}
              </span>
            </div>
          )}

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
                  <th className="py-3 px-3 text-center min-w-[165px]">
                    {tr(lang, 'الحالة والإجراءات', 'Statut & Actions', 'Status & Actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {levelStudents.map((st) => {
                  const rec = getEval(st);
                  const termRes = computePrimaryTermResult(rec.level, selectedTerm, rec, tamazightEnabled);
                  const outcome = computePrimaryAnnualOutcome(rec.level, rec, tamazightEnabled);
                  const decInfo = DECISION_META[outcome.finalDecision];
                  const isPublished = Boolean(rec.publishedTerms[selectedTerm]);
                  const isSubmitted = Boolean(rec.teacherSubmittedTerms?.[selectedTerm] || scopeSubmissionMeta);

                  return (
                    <tr key={st.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 font-extrabold text-slate-900 sticky start-0 bg-white z-10">
                        <div className="space-y-1">
                          <span className="block">{lang === 'ar' ? st.fullNameAr : st.fullNameFr}</span>
                          {isPublished ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-extrabold">
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              {tr(lang, 'منشور للولي', 'Publié', 'Published')}
                            </span>
                          ) : isSubmitted ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-extrabold">
                              <Clock className="w-2.5 h-2.5" />
                              {tr(lang, 'مُرسل للمراجعة', 'Soumis', 'Submitted')}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[9px] font-bold">
                              {tr(lang, 'مسودة', 'Brouillon', 'Draft')}
                            </span>
                          )}
                        </div>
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
                                  onUpdateEval(st.id, (prev) => {
                                    const updatedMastery = {
                                      ...prev.masteryByTerm[selectedTerm],
                                      [s.id]: next,
                                    };
                                    const isManual = Boolean(
                                      prev.generalRemarkManualByTerm?.[selectedTerm]
                                    );
                                    return {
                                      ...prev,
                                      masteryByTerm: {
                                        ...prev.masteryByTerm,
                                        [selectedTerm]: updatedMastery,
                                      },
                                      generalRemarkByTerm: isManual
                                        ? prev.generalRemarkByTerm
                                        : {
                                            ...prev.generalRemarkByTerm,
                                            [selectedTerm]: generateSmart1APRemark(
                                              updatedMastery,
                                              prev.exemptSubjectIds
                                            ),
                                          },
                                    };
                                  });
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
                              /* Languages & Mathematics: (CA [avg of sub-domains] + Exam) / 2 */
                              (() => {
                                const domainDefs = getSubjectDomainsForLevel(selectedLevel, s.id);
                                const domainValues = rec.caDomainScoresByTerm?.[selectedTerm]?.[s.id] ?? {};
                                const updateDomain = (domainId: string, val: number) => {
                                  const clamped = round2(Math.max(0, Math.min(10, val)));
                                  onUpdateEval(st.id, (prev) => {
                                    const prevTermDom = prev.caDomainScoresByTerm?.[selectedTerm] ?? {};
                                    const prevSubjDom = prevTermDom[s.id] ?? {};
                                    const nextSubjDom: Record<string, number> = {
                                      ...prevSubjDom,
                                      [domainId]: clamped,
                                    };
                                    const vals = domainDefs
                                      .map((d) => nextSubjDom[d.id] ?? breakdown.caScore ?? 0)
                                      .filter((n) => Number.isFinite(n));
                                    const nextCa =
                                      vals.length > 0
                                        ? round2(vals.reduce((a, b) => a + b, 0) / vals.length)
                                        : clamped;
                                    const prevTermCa = prev.caScoresByTerm?.[selectedTerm] ?? {};
                                    const prevTermExam = prev.examScoresByTerm?.[selectedTerm] ?? {};
                                    const examVal = prevTermExam[s.id] ?? breakdown.examScore ?? 0;
                                    const nextAvg = round2((nextCa + examVal) / 2);
                                    return {
                                      ...prev,
                                      caDomainScoresByTerm: {
                                        t1: prev.caDomainScoresByTerm?.t1 ?? {},
                                        t2: prev.caDomainScoresByTerm?.t2 ?? {},
                                        t3: prev.caDomainScoresByTerm?.t3 ?? {},
                                        [selectedTerm]: {
                                          ...prevTermDom,
                                          [s.id]: nextSubjDom,
                                        },
                                      },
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

                                return (
                                  <div className="inline-flex flex-col items-center gap-1 min-w-[116px]">
                                    {showDomains && domainDefs.length > 0 && (
                                      <div className="w-full space-y-0.5 rounded-lg bg-slate-50 border border-slate-200/80 p-1">
                                        {domainDefs.map((dom) => (
                                          <label
                                            key={dom.id}
                                            className="flex items-center justify-between gap-1 text-[8px] font-bold text-slate-500"
                                            title={lang === 'ar' ? dom.nameAr : lang === 'en' ? dom.nameEn : dom.nameFr}
                                          >
                                            <span className="truncate max-w-[56px] text-start">
                                              {lang === 'ar'
                                                ? dom.nameAr.split(' ')[0]
                                                : lang === 'en'
                                                ? dom.nameEn.split(' ')[0]
                                                : dom.nameFr.split(' ')[0]}
                                            </span>
                                            <input
                                              type="number"
                                              step="0.25"
                                              min={0}
                                              max={10}
                                              value={domainValues[dom.id] ?? breakdown.caScore ?? 0}
                                              onChange={(e) => updateDomain(dom.id, Number(e.target.value) || 0)}
                                              className="w-11 h-5 px-1 rounded border border-slate-200 bg-white text-center text-[10px] font-bold tabular-nums outline-none focus:border-[#0D9488]"
                                            />
                                          </label>
                                        ))}
                                      </div>
                                    )}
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
                                );
                              })()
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
                          <td className="py-2.5 px-3 min-w-[230px]">
                            <div className="space-y-1">
                              <input
                                value={
                                  rec.generalRemarkManualByTerm?.[selectedTerm]
                                    ? rec.generalRemarkByTerm[selectedTerm] ?? ''
                                    : rec.generalRemarkByTerm[selectedTerm] ||
                                      generateSmart1APRemark(
                                        rec.masteryByTerm[selectedTerm],
                                        rec.exemptSubjectIds
                                      )
                                }
                                onChange={(e) =>
                                  onUpdateEval(st.id, (prev) => ({
                                    ...prev,
                                    generalRemarkByTerm: {
                                      ...prev.generalRemarkByTerm,
                                      [selectedTerm]: e.target.value,
                                    },
                                    generalRemarkManualByTerm: {
                                      ...(prev.generalRemarkManualByTerm ?? {}),
                                      [selectedTerm]: true,
                                    },
                                  }))
                                }
                                className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] text-slate-800 outline-none focus:bg-white focus:border-[#0D9488]"
                              />
                              <div className="flex items-center justify-between gap-1 text-[9px] px-0.5">
                                {rec.generalRemarkManualByTerm?.[selectedTerm] ? (
                                  <>
                                    <span className="font-bold text-amber-700">
                                      {tr(lang, 'ملاحظة مخصّصة يدوياً', 'Personnalisée', 'Custom')}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onUpdateEval(st.id, (prev) => ({
                                          ...prev,
                                          generalRemarkByTerm: {
                                            ...prev.generalRemarkByTerm,
                                            [selectedTerm]: generateSmart1APRemark(
                                              prev.masteryByTerm[selectedTerm],
                                              prev.exemptSubjectIds
                                            ),
                                          },
                                          generalRemarkManualByTerm: {
                                            ...(prev.generalRemarkManualByTerm ?? {}),
                                            [selectedTerm]: false,
                                          },
                                        }))
                                      }
                                      className="font-extrabold text-[#1E3A8A] hover:underline"
                                    >
                                      {tr(lang, 'استعادة التلقائي', 'Auto', 'Reset Auto')}
                                    </button>
                                  </>
                                ) : (
                                  <span className="font-bold text-[#0F766E]">
                                    {tr(lang, 'تلقائي حسب مستويات التملّك', 'Auto selon maîtrise', 'Auto from mastery')}
                                  </span>
                                )}
                              </div>
                            </div>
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
                        <div className="inline-flex flex-wrap items-center justify-center gap-1.5">
                          {mode === 'admin' && onToggleStudentPublish && (
                            <button
                              type="button"
                              onClick={() => onToggleStudentPublish(st.id, selectedTerm)}
                              className={`h-8 px-2.5 rounded-lg text-[10px] font-extrabold inline-flex items-center gap-1 transition-colors ${
                                isPublished
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border border-emerald-300'
                                  : 'bg-[#0D9488] text-white hover:bg-[#0F766E]'
                              }`}
                              title={
                                isPublished
                                  ? tr(lang, 'سحب من الولي', 'Masquer au parent', 'Unpublish')
                                  : tr(lang, 'نشر فردي للولي', 'Publier au parent', 'Publish to parent')
                              }
                            >
                              {isPublished ? (
                                <>
                                  <EyeOff className="w-3 h-3" />
                                  <span>{tr(lang, 'منشور ✓', 'Publié ✓', 'Published ✓')}</span>
                                </>
                              ) : (
                                <>
                                  <Send className="w-3 h-3" />
                                  <span>{tr(lang, 'نشر للولي', 'Publier', 'Publish')}</span>
                                </>
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setPreviewStudent(st)}
                            className="h-8 px-2.5 rounded-lg bg-[#1E3A8A] hover:bg-[#172554] text-white text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>{tr(lang, 'الكشف', 'Bulletin', 'Card')}</span>
                          </button>
                          {mode === 'admin' && selectedTerm === 't3' && outcome.remedialEligible && onSaveRemedialResults && (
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
        classGroup={
          previewStudent
            ? classes.find((c) => c.id === previewStudent.classId) ?? targetClassForScope
            : undefined
        }
        record={previewStudent ? getEval(previewStudent) : null}
        term={selectedTerm}
        tamazightEnabled={tamazightEnabled}
        lang={lang}
      />

      {/* Interactive Class/Level/Trimester Excel Import Modal */}
      <PrimaryGradebookExcelModal
        open={excelImportOpen}
        onClose={() => setExcelImportOpen(false)}
        school={school}
        classGroup={targetClassForScope}
        level={selectedLevel}
        term={selectedTerm}
        students={levelStudents}
        primaryEvals={primaryEvals}
        tamazightEnabled={tamazightEnabled}
        lang={lang}
        onConfirmImport={handleConfirmExcelImport}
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
