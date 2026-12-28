import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  EyeOff,
  Lock,
  MessageSquareText,
  Printer,
  Send,
  ShieldOff,
  X,
} from 'lucide-react';
import type {
  ClassGroup,
  CurriculumSubject,
  GradeEntry,
  GradeLockConfig,
  GradeSubmissionMeta,
  Language,
  PublishedClassMeta,
  PublishedStudentReportMeta,
  QualitativeRating,
  School,
  Student,
  SubjectExemption,
  TermKey,
} from '../../types';
import { formatShortDate } from '../../i18n';
import { TODAY_ISO } from '../../data/initialData';
import {
  computeAnnualSummary,
  computeReportCard,
  EVALUATION_MODE_META,
  QUALITATIVE_META,
  TERM_META,
} from '../../utils/pedagogy';
import { Avatar } from '../Avatar';
import { ReportCardModal } from '../ReportCardModal';
import { ExcelToolsBar } from '../admin/ExcelToolsBar';
import { exportRowsToExcel, pickField } from '../../utils/excel';
import { getStudentOfficialId } from '../../utils/officialIds';

interface GradebookPanelProps {
  school: School;
  classGroup: ClassGroup;
  students: Student[];
  subjects: CurriculumSubject[];
  exemptions: SubjectExemption[];
  gradebook: Record<string, Record<string, GradeEntry>>;
  termGradebook?: Record<TermKey, Record<string, Record<string, GradeEntry>>>;
  activeTerm?: TermKey;
  onChangeTerm?: (term: TermKey) => void;
  gradeLockConfig?: GradeLockConfig;
  publishedMeta?: PublishedClassMeta;
  publishedStudentReports?: Record<TermKey, Record<string, PublishedStudentReportMeta>>;
  submittedMeta?: GradeSubmissionMeta;
  mode?: 'admin' | 'teacher';
  lang: Language;
  onUpdateGradeEntry: (
    studentId: string,
    subjectId: string,
    patch: Partial<GradeEntry>
  ) => void;
  onSubmitForReview?: (classId: string, term: TermKey) => void;
  onToggleStudentPublish?: (studentId: string, term: TermKey) => void;
  onPublishClassGrades?: (classId: string, term?: TermKey) => void;
}

export const GradebookPanel: React.FC<GradebookPanelProps> = ({
  school,
  classGroup,
  students,
  subjects,
  exemptions,
  gradebook,
  termGradebook,
  activeTerm = 't1',
  onChangeTerm,
  gradeLockConfig,
  publishedMeta,
  publishedStudentReports,
  submittedMeta,
  mode = 'teacher',
  lang,
  onUpdateGradeEntry,
  onSubmitForReview,
  onToggleStudentPublish,
  onPublishClassGrades,
}) => {
  const [remarkTarget, setRemarkTarget] = useState<{
    student: Student;
    subject: CurriculumSubject;
  } | null>(null);
  const [remarkDraft, setRemarkDraft] = useState('');
  const [previewStudent, setPreviewStudent] = useState<Student | null>(null);

  const orderedSubjects = useMemo(
    () => [...subjects].sort((a, b) => a.order - b.order),
    [subjects]
  );

  const openRemarkModal = (student: Student, subject: CurriculumSubject) => {
    const existing = gradebook[student.id]?.[subject.id];
    setRemarkDraft(lang === 'ar' ? existing?.remarkAr ?? '' : existing?.remarkFr ?? '');
    setRemarkTarget({ student, subject });
  };

  const handleSaveRemark = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remarkTarget) return;
    onUpdateGradeEntry(remarkTarget.student.id, remarkTarget.subject.id, {
      remarkAr: remarkDraft.trim(),
      remarkFr: remarkDraft.trim(),
    });
    setRemarkTarget(null);
  };

  const isLocked = Boolean(gradeLockConfig?.locked);
  const daysLeft = useMemo(() => {
    if (!gradeLockConfig?.deadlineDate) return null;
    const diffMs =
      new Date(gradeLockConfig.deadlineDate).getTime() - new Date(TODAY_ISO).getTime();
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  }, [gradeLockConfig?.deadlineDate]);

  const previewCard = useMemo(() => {
    if (!previewStudent) return null;
    return computeReportCard(
      orderedSubjects,
      gradebook[previewStudent.id],
      exemptions.filter((e) => e.studentId === previewStudent.id)
    );
  }, [previewStudent, orderedSubjects, gradebook, exemptions]);

  const previewAnnual = useMemo(() => {
    if (!previewStudent || activeTerm !== 't3' || !termGradebook) return undefined;
    const stEx = exemptions.filter((e) => e.studentId === previewStudent.id);
    return computeAnnualSummary(
      computeReportCard(orderedSubjects, termGradebook.t1[previewStudent.id], stEx),
      computeReportCard(orderedSubjects, termGradebook.t2[previewStudent.id], stEx),
      computeReportCard(orderedSubjects, termGradebook.t3[previewStudent.id], stEx)
    );
  }, [previewStudent, activeTerm, termGradebook, orderedSubjects, exemptions]);

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Animated Grade Entry Deadline Reminder OR Lock Banner */}
      {gradeLockConfig && (
        isLocked ? (
          <div className="rounded-2xl bg-red-50 border-2 border-red-200 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-red-900">
                  {lang === 'ar'
                    ? 'تم غلق فترة حجز النقاط من طرف الإدارة'
                    : 'La période de saisie des notes est verrouillée par la direction'}
                </p>
                <p className="text-xs text-red-700 mt-0.5">
                  {lang === 'ar'
                    ? 'حقول العلامات معطّلة للقراءة فقط حالياً. يرجى مراجعة الإدارة لفتحها عند الحاجة.'
                    : 'Les champs de notes sont en lecture seule.'}
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-red-600 text-white text-xs font-extrabold self-start sm:self-auto shrink-0">
              {lang === 'ar' ? '🔒 مغلق' : '🔒 Verrouillé'}
            </span>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-[#1E3A8A] via-[#0D9488] to-[#0F766E] text-white px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md shadow-[#0D9488]/20 animate-slide-up">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 -end-10 w-36 h-36 rounded-full bg-white/15 blur-2xl animate-pulse"
            />
            <div className="relative z-10 flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0 animate-pulse">
                <Clock className="w-5 h-5 text-amber-300" />
              </span>
              <div>
                <p className="text-xs sm:text-sm font-extrabold">
                  {lang === 'ar'
                    ? `تذكير: فترة حجز نقاط ${TERM_META[activeTerm].ar} مفتوحة حالياً`
                    : `Rappel : saisie des notes (${TERM_META[activeTerm].fr}) ouverte`}
                </p>
                <p className="text-[11px] text-teal-100 mt-0.5 tabular-nums">
                  {lang === 'ar'
                    ? `آخر أجل لإدخال العلامات: ${formatShortDate(gradeLockConfig.deadlineDate, lang)}`
                    : `Date limite de saisie : ${formatShortDate(gradeLockConfig.deadlineDate, lang)}`}
                </p>
              </div>
            </div>
            {daysLeft !== null && (
              <span className="relative z-10 px-3 py-1 rounded-full bg-amber-300 text-slate-950 text-xs font-extrabold tabular-nums self-start sm:self-auto shrink-0 animate-pulse">
                {daysLeft > 0
                  ? lang === 'ar'
                    ? `متبقي ${daysLeft} يوم`
                    : `${daysLeft} jour(s) restant(s)`
                  : daysLeft === 0
                  ? lang === 'ar'
                    ? 'اليوم هو آخر أجل!'
                    : "Dernier jour aujourd'hui !"
                  : lang === 'ar'
                  ? 'تجاوز الموعد المحدد'
                  : 'Échéance dépassée'}
              </span>
            )}
          </div>
        )
      )}

      {/* 3-Trimester Selector */}
      {onChangeTerm && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-white/90 border border-slate-200 shadow-xs">
            {(['t1', 't2', 't3'] as TermKey[]).map((tk) => {
              const active = activeTerm === tk;
              return (
                <button
                  key={tk}
                  type="button"
                  onClick={() => onChangeTerm(tk)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[#1E3A8A] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {lang === 'ar' ? TERM_META[tk].ar : TERM_META[tk].fr}
                </button>
              );
            })}
          </div>
          {activeTerm === 't3' && (
            <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
              {lang === 'ar'
                ? '✨ يتم عرض المعدل السنوي التلقائي ((ف1 + ف2 + ف3) ÷ 3) وقرار الانتقال'
                : '✨ Moyenne annuelle ((T1+T2+T3)÷3) & décision affichées'}
            </span>
          )}
        </div>
      )}
      {/* Toolbar */}
      <div className="rounded-2xl card-surface p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold text-slate-900">
                {lang === 'ar'
                  ? `دفتر حجز النقاط — ${classGroup.nameAr}`
                  : `Carnet de notes — ${classGroup.nameFr}`}
              </h2>
              {publishedMeta ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#0D9488]/12 text-[#0F766E] text-[11px] font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'ar'
                      ? `منشور للأولياء (${formatShortDate(publishedMeta.publishedAt, lang)})`
                      : `Publié (${formatShortDate(publishedMeta.publishedAt, lang)})`}
                  </span>
                </span>
              ) : submittedMeta ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'ar'
                      ? 'مُرسل للإدارة للمراجعة'
                      : 'Soumis à la direction'}
                  </span>
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold">
                  {lang === 'ar' ? 'مسودة غير منشورة' : 'Brouillon non publié'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {mode === 'teacher'
                ? lang === 'ar'
                  ? 'يتم حفظ النقاط وإرسالها للإدارة للمراجعة — الإدارة وحدها تنشر الكشوف لأولياء الأمور.'
                  : 'Les notes sont soumises à la direction — seule la direction publie aux parents.'
                : lang === 'ar'
                ? 'يتم حساب المعدل الفصلي المرجح تلقائياً وتُستثنى المواد المعفاة من مجموع المعاملات فوراً.'
                : 'La moyenne pondérée se calcule en temps réel en excluant automatiquement les dispenses.'}
            </p>
          </div>

          {mode === 'teacher' ? (
            <button
              type="button"
              onClick={() => onSubmitForReview?.(classGroup.id, activeTerm)}
              disabled={isLocked || orderedSubjects.length === 0 || students.length === 0}
              className="h-11 px-5 rounded-xl bg-[#1E3A8A] text-white text-sm font-bold hover:bg-[#172554] inline-flex items-center justify-center gap-2 shadow-sm shrink-0 disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
              <span>
                {lang === 'ar'
                  ? 'حفظ وإرسال للإدارة للمراجعة'
                  : 'Soumettre à la direction'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onPublishClassGrades?.(classGroup.id, activeTerm)}
              disabled={orderedSubjects.length === 0 || students.length === 0}
              className="h-11 px-5 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] inline-flex items-center justify-center gap-2 shadow-sm shrink-0 disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
              <span>
                {lang === 'ar'
                  ? 'نشر جماعي لكامل الفوج'
                  : 'Publier tout le groupe'}
              </span>
            </button>
          )}
        </div>

        {orderedSubjects.length > 0 && (
          <ExcelToolsBar
            lang={lang}
            titleAr={`نقاط ${classGroup.nameAr}`}
            titleFr={`Notes ${classGroup.nameFr}`}
            expectedColumnsAr={[
              'الرقم التعريفي',
              'اسم التلميذ',
              ...orderedSubjects.map((s) => s.nameAr),
            ]}
            expectedColumnsFr={[
              'ID Élève',
              'Élève',
              ...orderedSubjects.map((s) => s.nameFr),
            ]}
            onDownloadTemplate={() => {
              const headers = [
                lang === 'ar' ? 'الرقم التعريفي' : 'ID Élève',
                lang === 'ar' ? 'اسم التلميذ' : 'Élève',
                ...orderedSubjects.map((s) => (lang === 'ar' ? s.nameAr : s.nameFr)),
              ];
              const rows = students.map((st) => {
                const row: Record<string, string | number> = {};
                row[headers[0]] = getStudentOfficialId(st);
                row[headers[1]] = lang === 'ar' ? st.fullNameAr : st.fullNameFr;
                orderedSubjects.forEach((s) => {
                  const ex = gradebook[st.id]?.[s.id];
                  const col = lang === 'ar' ? s.nameAr : s.nameFr;
                  row[col] = s.evaluationMode === 'qualitative' ? (ex?.qualitative ?? '') : (ex?.score ?? '');
                });
                return row;
              });
              exportRowsToExcel(
                `scolify-gradebook-${classGroup.id}-template`,
                lang === 'ar' ? 'نموذج دفتر النقاط' : 'Modele Carnet',
                rows,
                headers,
                lang === 'ar'
              );
            }}
            onExport={() => {
              const avgHeader = lang === 'ar' ? 'المعدل الفصلي /20' : 'Moyenne /20';
              const headers = [
                lang === 'ar' ? 'الرقم التعريفي' : 'ID Élève',
                lang === 'ar' ? 'اسم التلميذ' : 'Élève',
                ...orderedSubjects.map((s) => (lang === 'ar' ? s.nameAr : s.nameFr)),
                avgHeader,
              ];
              const rows = students.map((st) => {
                const card = computeReportCard(
                  orderedSubjects,
                  gradebook[st.id],
                  exemptions.filter((e) => e.studentId === st.id)
                );
                const row: Record<string, string | number> = {};
                row[headers[0]] = getStudentOfficialId(st);
                row[headers[1]] = lang === 'ar' ? st.fullNameAr : st.fullNameFr;
                card.rows.forEach(({ subject, entry, exemption }) => {
                  const col = lang === 'ar' ? subject.nameAr : subject.nameFr;
                  if (exemption) {
                    row[col] = lang === 'ar' ? 'مُعفى' : 'Dispensé';
                  } else if (subject.evaluationMode === 'qualitative') {
                    row[col] = entry?.qualitative ? QUALITATIVE_META[entry.qualitative][lang] : '';
                  } else {
                    row[col] = typeof entry?.score === 'number' ? entry.score : '';
                  }
                });
                row[avgHeader] = card.hasNumeric ? Number(card.average.toFixed(2)) : lang === 'ar' ? 'وصفي' : 'Qualitatif';
                return row;
              });
              exportRowsToExcel(
                `scolify-gradebook-${classGroup.id}-export`,
                lang === 'ar' ? 'كشف النقاط' : 'Notes',
                rows,
                headers,
                lang === 'ar'
              );
            }}
            onConfirmImport={(rows) => {
              if (isLocked) return;
              rows.forEach((row) => {
                const rawId = pickField(row, ['الرقم التعريفي', 'id élève', 'id', 'matricule']);
                const rawName = pickField(row, ['اسم التلميذ', 'التلميذ', 'élève', 'nom']);
                const matchedStudent = students.find(
                  (st) =>
                    (rawId && getStudentOfficialId(st).toLowerCase() === rawId.toLowerCase()) ||
                    (rawName &&
                      (st.fullNameAr.includes(rawName) ||
                        st.fullNameFr.toLowerCase().includes(rawName.toLowerCase())))
                );
                if (!matchedStudent) return;
                orderedSubjects.forEach((subj) => {
                  const rawVal = pickField(row, [subj.nameAr, subj.nameFr]);
                  if (!rawVal) return;
                  if (subj.evaluationMode === 'qualitative') {
                    const lower = rawVal.toLowerCase();
                    if (lower.includes('ممتاز') || lower.includes('excel')) {
                      onUpdateGradeEntry(matchedStudent.id, subj.id, { qualitative: 'excellent' });
                    } else if (lower.includes('جيد') || lower.includes('très bien') || lower.includes('very_good')) {
                      onUpdateGradeEntry(matchedStudent.id, subj.id, { qualitative: 'very_good' });
                    } else if (lower.includes('طور') || lower.includes('cours') || lower.includes('develop')) {
                      onUpdateGradeEntry(matchedStudent.id, subj.id, { qualitative: 'developing' });
                    }
                  } else {
                    const parsed = parseFloat(rawVal.replace(',', '.'));
                    if (Number.isFinite(parsed)) {
                      const maxScore = subj.evaluationMode === 'numeric10' ? 10 : 20;
                      onUpdateGradeEntry(matchedStudent.id, subj.id, {
                        score: Math.max(0, Math.min(maxScore, parsed)),
                      });
                    }
                  }
                });
              });
            }}
          />
        )}
      </div>

      {orderedSubjects.length === 0 ? (
        <div className="rounded-3xl card-surface p-10 text-center text-sm text-slate-500">
          {lang === 'ar'
            ? 'لم يقم المدير بإضافة مواد أو أنشطة لهذا الفوج بعد.'
            : "Aucune matière configurée par la direction pour cette classe."}
        </div>
      ) : (
        <div className="rounded-2xl card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700">
                  <th className="py-3.5 px-4 text-start sticky start-0 bg-slate-50 z-10 min-w-[200px]">
                    {lang === 'ar' ? 'التلميذ(ة)' : 'Élève'}
                  </th>
                  {orderedSubjects.map((subj) => {
                    const meta = EVALUATION_MODE_META[subj.evaluationMode];
                    return (
                      <th
                        key={subj.id}
                        className="py-3 px-3 text-center border-s border-slate-100 min-w-[148px]"
                      >
                        <p className="font-extrabold text-slate-900 truncate max-w-[160px] mx-auto">
                          {lang === 'ar' ? subj.nameAr : subj.nameFr}
                        </p>
                        <div className="flex items-center justify-center gap-1.5 mt-1 text-[10px] font-bold">
                          <span className="px-1.5 py-0.5 rounded bg-[#1E3A8A]/10 text-[#1E3A8A] tabular-nums">
                            {lang === 'ar' ? `م ${subj.coefficient}` : `C.${subj.coefficient}`}
                          </span>
                          <span className="text-slate-500">
                            {lang === 'ar' ? meta.shortAr : meta.shortFr}
                          </span>
                        </div>
                      </th>
                    );
                  })}
                  <th className="py-3 px-3 text-center border-s border-slate-200 bg-[#F0FDFA] text-[#0F766E] min-w-[110px]">
                    {lang === 'ar' ? 'مجموع المعاملات' : 'Coeff. actif'}
                  </th>
                  <th className="py-3 px-4 text-center border-s border-slate-200 bg-[#1E3A8A]/[0.05] text-[#1E3A8A] min-w-[130px]">
                    {lang === 'ar' ? `معدل ${TERM_META[activeTerm].shortAr}` : `Moy. ${TERM_META[activeTerm].shortFr}`}
                  </th>
                  {activeTerm === 't3' && termGradebook && (
                    <th className="py-3 px-4 text-center border-s border-slate-200 bg-emerald-50 text-emerald-800 min-w-[140px]">
                      {lang === 'ar' ? 'المعدل السنوي' : 'Moy. annuelle'}
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((st) => {
                  const stExemptions = exemptions.filter((e) => e.studentId === st.id);
                  const card = computeReportCard(
                    orderedSubjects,
                    gradebook[st.id],
                    stExemptions
                  );
                  const stName = lang === 'ar' ? st.fullNameAr : st.fullNameFr;

                  return (
                    <tr key={st.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 sticky start-0 bg-white z-10 border-e border-slate-100">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar name={stName} src={st.avatarUrl} size="sm" tone="teal" />
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 truncate">{stName}</p>
                              <p dir="ltr" className="font-mono text-[10px] font-bold text-[#1E3A8A]/80 text-start">
                                {getStudentOfficialId(st)}
                              </p>
                              {card.exemptCount > 0 && (
                                <p className="text-[10px] font-bold text-amber-700">
                                  {lang === 'ar'
                                    ? `${card.exemptCount} إعفاء نشط`
                                    : `${card.exemptCount} dispense(s)`}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {mode === 'admin' && onToggleStudentPublish && (() => {
                              const stPub = Boolean(publishedStudentReports?.[activeTerm]?.[st.id]);
                              return (
                                <button
                                  type="button"
                                  onClick={() => onToggleStudentPublish(st.id, activeTerm)}
                                  className={`h-7 px-2 rounded-lg text-[10px] font-extrabold inline-flex items-center gap-1 transition-colors ${
                                    stPub
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                      : 'bg-[#0D9488] text-white hover:bg-[#0F766E]'
                                  }`}
                                  title={
                                    stPub
                                      ? lang === 'ar' ? 'سحب من الولي' : 'Masquer'
                                      : lang === 'ar' ? 'نشر للولي' : 'Publier'
                                  }
                                >
                                  {stPub ? <EyeOff className="w-3 h-3" /> : <Send className="w-3 h-3" />}
                                  <span>{stPub ? (lang === 'ar' ? 'منشور' : 'Publié') : (lang === 'ar' ? 'نشر' : 'Publier')}</span>
                                </button>
                              );
                            })()}
                            <button
                              type="button"
                              onClick={() => setPreviewStudent(st)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-[#1E3A8A] hover:bg-slate-100 shrink-0"
                              title={lang === 'ar' ? 'معاينة الكشف' : 'Aperçu bulletin'}
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </td>

                      {card.rows.map(({ subject, entry, exemption }) => {
                        if (exemption) {
                          return (
                            <td
                              key={subject.id}
                              className="py-2.5 px-2.5 text-center border-s border-slate-100 bg-slate-100/80"
                              title={lang === 'ar' ? exemption.reasonAr : exemption.reasonFr}
                            >
                              <div className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-100 text-amber-900 text-[11px] font-extrabold border border-amber-200">
                                <ShieldOff className="w-3 h-3" />
                                <span>{lang === 'ar' ? 'مُعفى' : 'Dispensé'}</span>
                              </div>
                            </td>
                          );
                        }

                        if (subject.evaluationMode === 'qualitative') {
                          return (
                            <td
                              key={subject.id}
                              className="py-2.5 px-2.5 text-center border-s border-slate-100"
                            >
                              <div className="flex items-center justify-center gap-1">
                                <select
                                  disabled={isLocked}
                                  value={entry?.qualitative ?? ''}
                                  onChange={(e) =>
                                    onUpdateGradeEntry(st.id, subject.id, {
                                      qualitative: (e.target.value || undefined) as
                                        | QualitativeRating
                                        | undefined,
                                    })
                                  }
                                  className="h-9 px-2 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-800 outline-none focus:border-[#0D9488] max-w-[112px] disabled:opacity-55 disabled:bg-slate-100"
                                >
                                  <option value="">—</option>
                                  {(['excellent', 'very_good', 'developing'] as QualitativeRating[]).map(
                                    (q) => (
                                      <option key={q} value={q}>
                                        {QUALITATIVE_META[q][lang]}
                                      </option>
                                    )
                                  )}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => openRemarkModal(st, subject)}
                                  className={`p-1.5 rounded-lg hover:bg-slate-100 shrink-0 ${
                                    entry?.remarkAr ? 'text-[#0D9488]' : 'text-slate-300'
                                  }`}
                                  title={lang === 'ar' ? 'إضافة ملاحظة' : 'Remarque'}
                                >
                                  <MessageSquareText className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          );
                        }

                        const maxScore = subject.evaluationMode === 'numeric10' ? 10 : 20;
                        return (
                          <td
                            key={subject.id}
                            className="py-2.5 px-2.5 text-center border-s border-slate-100"
                          >
                            <div className="flex items-center justify-center gap-1">
                              <input
                                type="number"
                                disabled={isLocked}
                                min={0}
                                max={maxScore}
                                step={0.5}
                                dir="ltr"
                                value={entry?.score ?? ''}
                                placeholder={`/${maxScore}`}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  if (raw === '') {
                                    onUpdateGradeEntry(st.id, subject.id, { score: undefined });
                                    return;
                                  }
                                  const parsed = Math.max(0, Math.min(maxScore, Number(raw)));
                                  onUpdateGradeEntry(st.id, subject.id, { score: parsed });
                                }}
                                className="w-16 h-9 px-2 rounded-lg border border-slate-200 bg-white text-center text-sm font-extrabold text-[#1E3A8A] tabular-nums outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15 disabled:opacity-55 disabled:bg-slate-100"
                              />
                              <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                                /{maxScore}
                              </span>
                              <button
                                type="button"
                                onClick={() => openRemarkModal(st, subject)}
                                className={`p-1 rounded-lg hover:bg-slate-100 shrink-0 ${
                                  entry?.remarkAr ? 'text-[#0D9488]' : 'text-slate-300'
                                }`}
                                title={lang === 'ar' ? 'إضافة ملاحظة' : 'Remarque'}
                              >
                                <MessageSquareText className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        );
                      })}

                      <td className="py-3 px-3 text-center border-s border-slate-200 bg-[#F0FDFA]/50 tabular-nums">
                        <span className="text-sm font-extrabold text-[#0F766E]">
                          {card.totalCoeff}
                        </span>
                        {card.totalCoeff < card.nominalCoeff && (
                          <span className="block text-[10px] text-amber-700 font-semibold">
                            {lang === 'ar'
                              ? `(بدل ${card.nominalCoeff})`
                              : `(sur ${card.nominalCoeff})`}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center border-s border-slate-200 bg-[#1E3A8A]/[0.03] tabular-nums">
                        {card.hasNumeric ? (
                          <div>
                            <span className="text-base font-extrabold text-[#1E3A8A]">
                              {card.average.toFixed(2)}
                            </span>
                            <span className="text-[11px] text-slate-500"> /20</span>
                          </div>
                        ) : (
                          <span className="text-[11px] font-bold text-[#0F766E]">
                            {lang === 'ar' ? 'تقييم وصفي' : 'Qualitatif'}
                          </span>
                        )}
                      </td>

                      {activeTerm === 't3' && termGradebook && (
                        <td className="py-3 px-3 text-center border-s border-slate-200 bg-emerald-50/50 tabular-nums">
                          {(() => {
                            const ann = computeAnnualSummary(
                              computeReportCard(orderedSubjects, termGradebook.t1[st.id], stExemptions),
                              computeReportCard(orderedSubjects, termGradebook.t2[st.id], stExemptions),
                              computeReportCard(orderedSubjects, termGradebook.t3[st.id], stExemptions)
                            );
                            if (!ann.hasNumeric) {
                              return (
                                <span className="text-[11px] font-bold text-slate-500">—</span>
                              );
                            }
                            return (
                              <div className="space-y-0.5">
                                <span className="text-base font-extrabold text-emerald-800">
                                  {ann.annualAverage.toFixed(2)}
                                </span>
                                <span className="block text-[9px] font-semibold text-slate-500 whitespace-nowrap">
                                  {`T1:${ann.t1Avg.toFixed(2)} · T2:${ann.t2Avg.toFixed(2)} · T3:${ann.t3Avg.toFixed(2)}`}
                                </span>
                                <span
                                  className={`block text-[10px] font-extrabold ${
                                    ann.promoted ? 'text-emerald-700' : 'text-amber-700'
                                  }`}
                                >
                                  {ann.promoted
                                    ? lang === 'ar'
                                      ? 'ناجح ومنتقل'
                                      : 'Admis'
                                    : lang === 'ar'
                                    ? 'يحتاج دعم'
                                    : 'À soutenir'}
                                </span>
                              </div>
                            );
                          })()}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Remark Editor Modal */}
      {remarkTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4 animate-fade-in"
          onClick={() => setRemarkTarget(null)}
        >
          <form
            onSubmit={handleSaveRemark}
            className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 p-5 space-y-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {lang === 'ar' ? 'ملاحظة المربية في الكشف' : 'Appréciation de la matière'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'ar' ? remarkTarget.student.fullNameAr : remarkTarget.student.fullNameFr} ·{' '}
                  {lang === 'ar' ? remarkTarget.subject.nameAr : remarkTarget.subject.nameFr}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRemarkTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={3}
              value={remarkDraft}
              onChange={(e) => setRemarkDraft(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'مثال: مشارك بفعالية وتقدم ملحوظ في هذا الفصل'
                  : 'Ex : Très actif et beaux progrès ce trimestre'
              }
              className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 outline-none focus:bg-white focus:border-[#0D9488]"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRemarkTarget(null)}
                className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                {lang === 'ar' ? 'إلغاء' : 'Annuler'}
              </button>
              <button
                type="submit"
                className="h-9 px-5 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E]"
              >
                {lang === 'ar' ? 'حفظ الملاحظة' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Report Card Preview Modal */}
      <ReportCardModal
        open={!!previewStudent}
        onClose={() => setPreviewStudent(null)}
        student={previewStudent}
        school={school}
        classGroup={classGroup}
        reportCard={previewCard ?? undefined}
        annualSummary={previewAnnual}
        termLabel={
          lang === 'ar'
            ? `كشف النقاط — ${TERM_META[activeTerm].ar} 2026/2027`
            : `Bulletin scolaire — ${TERM_META[activeTerm].fr} (2026/2027)`
        }
        lang={lang}
      />
    </div>
  );
};
