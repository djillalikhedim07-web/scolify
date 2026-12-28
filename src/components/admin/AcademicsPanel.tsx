import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  EyeOff,
  Plus,
  Printer,
  Send,
  ShieldOff,
  Trash2,
} from 'lucide-react';
import type {
  ClassGroup,
  CurriculumSubject,
  GradeEntry,
  GradeSubmissionMeta,
  HomeworkAttachment,
  HomeworkItem,
  Language,
  PrimaryLevelCode,
  PrimaryStudentEval,
  PublishedClassMeta,
  PublishedStudentReportMeta,
  School,
  Student,
  SubjectExemption,
  TermKey,
} from '../../types';
import { formatShortDate, tr } from '../../i18n';
import { computeAnnualSummary, computeReportCard, TERM_META } from '../../utils/pedagogy';
import { Avatar } from '../Avatar';
import { ReportCardModal } from '../ReportCardModal';
import { PrimaryReportCardModal } from './PrimaryReportCardModal';
import { PrimaryEvaluationPanel } from './PrimaryEvaluationPanel';
import { GradebookPanel } from '../teacher/GradebookPanel';
import {
  AttachmentChips,
  AttachmentPreviewModal,
  HomeworkAttachmentUploader,
} from '../HomeworkAttachments';
import { ExcelToolsBar } from './ExcelToolsBar';
import { exportRowsToExcel } from '../../utils/excel';
import { getStudentOfficialId } from '../../utils/officialIds';
import {
  buildEmptyPrimaryEval,
  computePrimaryTermResult,
  detectPrimaryLevelFromClass,
  PRIMARY_LEVEL_META,
} from '../../data/algerianPrimaryRules';

interface AcademicsPanelProps {
  school: School;
  classes: ClassGroup[];
  students: Student[];
  homework: HomeworkItem[];
  subjects: CurriculumSubject[];
  exemptions: SubjectExemption[];
  gradebook: Record<string, Record<string, GradeEntry>>;
  termGradebook?: Record<TermKey, Record<string, Record<string, GradeEntry>>>;
  activeTerm?: TermKey;
  onChangeTerm?: (term: TermKey) => void;
  publishedClasses: Record<string, PublishedClassMeta>;
  publishedStudentReports?: Record<TermKey, Record<string, PublishedStudentReportMeta>>;
  submittedClasses?: Record<string, GradeSubmissionMeta>;
  primaryEvals?: Record<string, PrimaryStudentEval>;
  tamazightEnabled?: boolean;
  onToggleTamazight?: () => void;
  onUpdatePrimaryEval?: (
    studentId: string,
    updater: (prev: PrimaryStudentEval) => PrimaryStudentEval
  ) => void;
  onTogglePrimaryStudentPublish?: (studentId: string, term: TermKey) => void;
  onPublishPrimaryLevelResults?: (
    levelOrClassId: PrimaryLevelCode | string,
    term: TermKey
  ) => void;
  onSaveRemedialResults?: (student: Student, scores: Record<string, number>) => void;
  onUpdateGradeEntry?: (
    studentId: string,
    subjectId: string,
    patch: Partial<GradeEntry>
  ) => void;
  onToggleStudentReportPublish?: (studentId: string, term?: TermKey) => void;
  onPublishClassGrades?: (classId: string, term?: TermKey) => void;
  lang: Language;
  onAddHomework: (item: Omit<HomeworkItem, 'id' | 'schoolId' | 'createdAt'>) => void;
  onDeleteHomework: (id: string) => void;
  onImportGrades?: (classId: string, rows: Record<string, string>[]) => void;
  viewMode?: 'all' | 'grades' | 'homework';
}

export const AcademicsPanel: React.FC<AcademicsPanelProps> = ({
  school,
  classes,
  students,
  homework,
  subjects,
  exemptions,
  gradebook,
  termGradebook,
  activeTerm = 't1',
  onChangeTerm,
  publishedClasses,
  publishedStudentReports,
  submittedClasses = {},
  primaryEvals = {},
  tamazightEnabled = false,
  onToggleTamazight,
  onUpdatePrimaryEval,
  onTogglePrimaryStudentPublish,
  onPublishPrimaryLevelResults,
  onSaveRemedialResults,
  onUpdateGradeEntry,
  onToggleStudentReportPublish,
  onPublishClassGrades,
  lang,
  onAddHomework,
  onDeleteHomework,
  onImportGrades,
  viewMode = 'all',
}) => {
  const [classId, setClassId] = useState(classes[0]?.id ?? '');
  const [subject, setSubject] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('2026-12-30');
  const [attachments, setAttachments] = useState<HomeworkAttachment[]>([]);
  const [previewAttachment, setPreviewAttachment] = useState<HomeworkAttachment | null>(null);
  const [reportStudent, setReportStudent] = useState<Student | null>(null);
  const [primaryReportStudent, setPrimaryReportStudent] = useState<Student | null>(null);
  const [interactiveGradebookOpen, setInteractiveGradebookOpen] = useState(false);

  const selectedClassId = classes.some((c) => c.id === classId)
    ? classId
    : classes[0]?.id ?? '';
  const selectedClass = classes.find((c) => c.id === selectedClassId);
  const selectedPrimaryLevel = detectPrimaryLevelFromClass(selectedClass);
  const classStudents = useMemo(
    () => students.filter((s) => s.classId === selectedClassId),
    [students, selectedClassId]
  );
  const classSubmissionMeta = submittedClasses[`${selectedClassId}:${activeTerm}`];

  const classSubjects = useMemo(
    () =>
      subjects
        .filter((s) => s.classId === selectedClassId)
        .sort((a, b) => a.order - b.order),
    [subjects, selectedClassId]
  );

  const activeSubjectValue =
    subject ||
    (classSubjects[0] ? (lang === 'ar' ? classSubjects[0].nameAr : classSubjects[0].nameFr) : 'اللغة العربية');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const matched = classSubjects.find(
      (s) => s.nameAr === activeSubjectValue || s.nameFr === activeSubjectValue
    );
    onAddHomework({
      classId: selectedClassId,
      subjectAr: matched?.nameAr ?? activeSubjectValue.trim(),
      subjectFr: matched?.nameFr ?? activeSubjectValue.trim(),
      titleAr: title.trim(),
      titleFr: title.trim(),
      descriptionAr: description.trim() || title.trim(),
      descriptionFr: description.trim() || title.trim(),
      dueDate: dueDate || '2026-12-30',
      attachments: attachments.length > 0 ? attachments : undefined,
    });
    setTitle('');
    setDescription('');
    setAttachments([]);
  };

  const getComputedCard = (student: Student, term: TermKey = activeTerm) => {
    const stSubjects = subjects.filter((s) => s.classId === student.classId);
    const stExemptions = exemptions.filter((e) => e.studentId === student.id);
    const gb = termGradebook ? termGradebook[term] : gradebook;
    return computeReportCard(stSubjects, gb[student.id], stExemptions);
  };

  const getAnnualSummary = (student: Student) => {
    if (!termGradebook) return undefined;
    return computeAnnualSummary(
      getComputedCard(student, 't1'),
      getComputedCard(student, 't2'),
      getComputedCard(student, 't3')
    );
  };

  const inputClass =
    'w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 outline-none focus:bg-white focus:border-[#0D9488]';

  return (
    <div className="space-y-6 animate-slide-up">
      {(viewMode === 'all' || viewMode === 'homework') && (
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Post Daily Homework with rich multi-format attachments */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 rounded-2xl card-surface p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {lang === 'ar' ? 'نشر واجب منزلي جديد' : 'Publier un devoir'}
              </h2>
              <p className="text-xs text-slate-500">
                {lang === 'ar' ? 'يظهر فوراً لأولياء أمور القسم مع المرفقات' : 'Visible immédiatement avec pièces jointes'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">
                {lang === 'ar' ? 'القسم / الفوج' : 'Classe'}
              </span>
              <select
                value={selectedClassId}
                onChange={(e) => {
                  setClassId(e.target.value);
                  setSubject('');
                }}
                className={inputClass}
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'ar' ? c.nameAr : c.nameFr}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">
                {lang === 'ar' ? 'المادة' : 'Matière'}
              </span>
              {classSubjects.length > 0 ? (
                <select
                  value={activeSubjectValue}
                  onChange={(e) => setSubject(e.target.value)}
                  className={inputClass}
                >
                  {classSubjects.map((s) => {
                    const label = lang === 'ar' ? s.nameAr : s.nameFr;
                    return (
                      <option key={s.id} value={label}>
                        {label}
                      </option>
                    );
                  })}
                </select>
              ) : (
                <input
                  value={activeSubjectValue}
                  onChange={(e) => setSubject(e.target.value)}
                  className={inputClass}
                />
              )}
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">
              {lang === 'ar' ? 'عنوان الواجب *' : 'Titre du devoir *'}
            </span>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={lang === 'ar' ? 'مثال: تمرين القراءة ص 18' : 'Ex : Lecture p.18'}
              className={inputClass}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">
              {lang === 'ar' ? 'تفاصيل وتعليمات' : 'Consignes'}
            </span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 outline-none focus:bg-white focus:border-[#0D9488]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">
              {lang === 'ar' ? 'تاريخ التسليم' : 'À rendre pour le'}
            </span>
            <input
              type="date"
              dir="ltr"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
          </label>

          <HomeworkAttachmentUploader
            attachments={attachments}
            onChange={setAttachments}
            lang={lang}
          />

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] inline-flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'ar' ? 'نشر الواجب للأولياء' : 'Publier le devoir'}</span>
          </button>
        </form>

        {/* Published Homework List */}
        <section className="xl:col-span-7 rounded-2xl card-surface overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900">
              {lang === 'ar' ? 'الواجبات المنشورة حالياً' : 'Devoirs publiés'}
            </h3>
          </div>
          {homework.length === 0 ? (
            <p className="py-12 px-6 text-center text-sm text-slate-500">
              {lang === 'ar' ? 'لا توجد واجبات منشورة بعد.' : 'Aucun devoir publié.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {homework.map((item) => {
                const cls = classes.find((c) => c.id === item.classId);
                return (
                  <div
                    key={item.id}
                    className="p-5 flex items-start justify-between gap-4 hover:bg-slate-50/60"
                  >
                    <div className="space-y-2 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#1E3A8A]/10 text-[#1E3A8A] font-bold">
                          {lang === 'ar' ? item.subjectAr : item.subjectFr}
                        </span>
                        <span className="text-slate-500 font-semibold">
                          {cls ? (lang === 'ar' ? cls.nameAr : cls.nameFr) : ''}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#0F766E] font-semibold tabular-nums">
                          <Calendar className="w-3 h-3" />
                          {formatShortDate(item.dueDate, lang)}
                        </span>
                      </div>
                      <h4 className="text-sm font-extrabold text-slate-900">
                        {lang === 'ar' ? item.titleAr : item.titleFr}
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {lang === 'ar' ? item.descriptionAr : item.descriptionFr}
                      </p>
                      {item.attachments && item.attachments.length > 0 && (
                        <AttachmentChips
                          attachments={item.attachments}
                          lang={lang}
                          onPreview={setPreviewAttachment}
                          compact
                        />
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteHomework(item.id)}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                      aria-label="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
      )}

      {/* Term Report Cards Grid (Live Connected to Curriculum + Gradebook + Exemptions) */}
      {(viewMode === 'all' || viewMode === 'grades') && (
      <section className="rounded-2xl card-surface overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Award className="w-5 h-5 text-[#F59E0B] shrink-0" />
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  {lang === 'ar' ? 'كشوف النقاط الفصلية (متزامنة مع دفتر النقاط)' : 'Bulletins scolaires trimestriels'}
                </h3>
                <p className="text-xs text-slate-500">
                  {lang === 'ar'
                    ? 'المعدلات محسوبة آلياً حسب المواد والمعاملات والإعفاءات المعتمدة لكل تلميذ.'
                    : 'Moyennes calculées en direct selon les coefficients et dispenses.'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
              {onChangeTerm && (
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
                  {(['t1', 't2', 't3'] as TermKey[]).map((tk) => (
                    <button
                      key={tk}
                      type="button"
                      onClick={() => onChangeTerm(tk)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all ${
                        activeTerm === tk
                          ? 'bg-[#1E3A8A] text-white shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {lang === 'ar' ? TERM_META[tk].ar : TERM_META[tk].fr}
                    </button>
                  ))}
                </div>
              )}
              <select
                aria-label={lang === 'ar' ? 'تصفية حسب الفوج' : 'Filtrer par groupe'}
                value={selectedClassId}
                onChange={(e) => setClassId(e.target.value)}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'ar' ? c.nameAr : c.nameFr}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setInteractiveGradebookOpen((v) => !v)}
                className={`h-9 px-3.5 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors ${
                  interactiveGradebookOpen
                    ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                    : 'bg-indigo-50 text-[#1E3A8A] border-indigo-200 hover:bg-indigo-100'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>
                  {interactiveGradebookOpen
                    ? tr(lang, 'إخفاء دفتر التنقيط', 'Fermer la saisie', 'Close Gradebook')
                    : tr(lang, 'حجز / تعديل النقاط', 'Saisir les notes', 'Enter / Edit Grades')}
                </span>
              </button>
              <button
                type="button"
                disabled={classStudents.length === 0}
                onClick={() => {
                  if (selectedPrimaryLevel && onPublishPrimaryLevelResults) {
                    onPublishPrimaryLevelResults(selectedClassId, activeTerm);
                  } else {
                    onPublishClassGrades?.(selectedClassId, activeTerm);
                  }
                }}
                className="h-9 px-4 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs disabled:opacity-40 whitespace-nowrap"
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
            </div>
          </div>

          {classSubmissionMeta && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 font-bold">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                {tr(
                  lang,
                  `تم إرسال نقاط هذا الفوج للمراجعة من طرف ${classSubmissionMeta.submittedByAr} (${TERM_META[activeTerm].ar}) — اضغط "نشر للولي" أو "نشر جماعي" لإتاحتها للأولياء.`,
                  `Notes soumises par ${classSubmissionMeta.submittedByFr} (${TERM_META[activeTerm].shortFr}) — prêtes à être publiées.`,
                  `Grades submitted by ${classSubmissionMeta.submittedByFr} (${TERM_META[activeTerm].en}) — ready to publish.`
                )}
              </span>
            </div>
          )}

          {interactiveGradebookOpen && selectedClass && (
            <div className="pt-3 border-t border-slate-100">
              {selectedPrimaryLevel ? (
                <PrimaryEvaluationPanel
                  school={school}
                  students={students}
                  classes={classes}
                  fixedClassId={selectedClass.id}
                  mode="admin"
                  primaryEvals={primaryEvals}
                  submittedClasses={submittedClasses}
                  tamazightEnabled={tamazightEnabled}
                  onToggleTamazight={onToggleTamazight}
                  lang={lang}
                  activeTerm={activeTerm}
                  onChangeTerm={onChangeTerm}
                  onUpdateEval={(studentId, updater) => onUpdatePrimaryEval?.(studentId, updater)}
                  onToggleStudentPublish={onTogglePrimaryStudentPublish}
                  onPublishLevelResults={onPublishPrimaryLevelResults}
                  onSaveRemedialResults={onSaveRemedialResults}
                />
              ) : (
                <GradebookPanel
                  school={school}
                  classGroup={selectedClass}
                  students={classStudents}
                  subjects={classSubjects}
                  exemptions={exemptions}
                  gradebook={termGradebook?.[activeTerm] ?? gradebook}
                  termGradebook={termGradebook}
                  activeTerm={activeTerm}
                  onChangeTerm={onChangeTerm}
                  publishedMeta={publishedClasses[selectedClass.id]}
                  publishedStudentReports={publishedStudentReports}
                  submittedMeta={classSubmissionMeta}
                  mode="admin"
                  lang={lang}
                  onUpdateGradeEntry={(stId, subjId, patch) =>
                    onUpdateGradeEntry?.(stId, subjId, patch)
                  }
                  onToggleStudentPublish={onToggleStudentReportPublish}
                  onPublishClassGrades={onPublishClassGrades}
                />
              )}
            </div>
          )}

          <ExcelToolsBar
            lang={lang}
            titleAr="دفتر النقاط والمعدلات"
            titleFr="Notes & Moyennes"
            expectedColumnsAr={[
              'الرقم التعريفي',
              'اسم التلميذ',
              ...classSubjects.map((s) => s.nameAr),
            ]}
            expectedColumnsFr={[
              'ID Élève',
              'Élève',
              ...classSubjects.map((s) => s.nameFr),
            ]}
            onDownloadTemplate={() => {
              const clsStudents = students.filter((s) => s.classId === selectedClassId);
              const headers = [
                lang === 'ar' ? 'الرقم التعريفي' : 'ID Élève',
                lang === 'ar' ? 'اسم التلميذ' : 'Élève',
                ...classSubjects.map((s) => (lang === 'ar' ? s.nameAr : s.nameFr)),
              ];
              const rows = clsStudents.map((st) => {
                const row: Record<string, string | number> = {};
                row[headers[0]] = getStudentOfficialId(st);
                row[headers[1]] = lang === 'ar' ? st.fullNameAr : st.fullNameFr;
                classSubjects.forEach((s) => {
                  row[lang === 'ar' ? s.nameAr : s.nameFr] = '';
                });
                return row;
              });
              exportRowsToExcel(
                `scolify-grades-template-${selectedClassId}`,
                lang === 'ar' ? 'نموذج النقاط' : 'Modele Notes',
                rows,
                headers,
                lang === 'ar'
              );
            }}
            onExport={() => {
              const avgHeader = lang === 'ar' ? 'المعدل الفصلي /20' : 'Moyenne /20';
              const groupHeader = lang === 'ar' ? 'الفوج' : 'Groupe';
              const headers = [
                lang === 'ar' ? 'الرقم التعريفي' : 'ID Élève',
                lang === 'ar' ? 'اسم التلميذ' : 'Élève',
                groupHeader,
                ...classSubjects.map((s) => (lang === 'ar' ? s.nameAr : s.nameFr)),
                avgHeader,
              ];
              const targetStudents = students.filter((s) => s.classId === selectedClassId);
              const rows = targetStudents.map((st) => {
                const cls = classes.find((c) => c.id === st.classId);
                const card = getComputedCard(st);
                const row: Record<string, string | number> = {};
                row[headers[0]] = getStudentOfficialId(st);
                row[headers[1]] = lang === 'ar' ? st.fullNameAr : st.fullNameFr;
                row[groupHeader] = cls ? (lang === 'ar' ? cls.nameAr : cls.nameFr) : '';
                classSubjects.forEach((s) => {
                  const matched = card.rows.find((r) => r.subject.id === s.id);
                  const col = lang === 'ar' ? s.nameAr : s.nameFr;
                  if (matched?.exemption) {
                    row[col] = lang === 'ar' ? 'مُعفى' : 'Dispensé';
                  } else if (s.evaluationMode === 'qualitative') {
                    row[col] = matched?.entry?.qualitative ?? '';
                  } else {
                    row[col] = typeof matched?.entry?.score === 'number' ? matched.entry.score : '';
                  }
                });
                row[avgHeader] = card.hasNumeric ? Number(card.average.toFixed(2)) : lang === 'ar' ? 'وصفي' : 'Qualitatif';
                return row;
              });
              exportRowsToExcel(
                `scolify-averages-${selectedClassId}`,
                lang === 'ar' ? 'المعدلات الفصلية' : 'Moyennes',
                rows,
                headers,
                lang === 'ar'
              );
            }}
            onConfirmImport={(rows) => {
              onImportGrades?.(selectedClassId, rows);
            }}
          />
        </div>
        <div className="divide-y divide-slate-100">
          {classStudents.length === 0 ? (
            <p className="py-10 px-6 text-center text-sm text-slate-500">
              {tr(lang, 'لا يوجد تلاميذ مسجلون في هذا الفوج حالياً.', 'Aucun élève dans ce groupe.', 'No students in this class yet.')}
            </p>
          ) : (
            classStudents.map((st) => {
              const cls = classes.find((c) => c.id === st.classId);
              const primaryLvl = detectPrimaryLevelFromClass(cls);
              const pEval = primaryLvl
                ? primaryEvals[st.id] ?? buildEmptyPrimaryEval(st, primaryLvl)
                : null;
              const pTermRes =
                primaryLvl && pEval
                  ? computePrimaryTermResult(primaryLvl, activeTerm, pEval, tamazightEnabled)
                  : null;
              const card = getComputedCard(st);
              const isPublished = primaryLvl
                ? Boolean(pEval?.publishedTerms[activeTerm])
                : Boolean(publishedStudentReports?.[activeTerm]?.[st.id]);
              const isSubmitted = primaryLvl
                ? Boolean(pEval?.teacherSubmittedTerms?.[activeTerm] || classSubmissionMeta)
                : Boolean(classSubmissionMeta);
              const name = lang === 'ar' ? st.fullNameAr : st.fullNameFr;

              return (
                <div
                  key={st.id}
                  className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={name} src={st.avatarUrl} size="sm" tone="navy" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-slate-900 truncate">{name}</p>
                        <span
                          dir="ltr"
                          className="px-1.5 py-0.5 rounded bg-[#1E3A8A]/10 text-[#1E3A8A] font-mono text-[10px] font-bold shrink-0"
                        >
                          {getStudentOfficialId(st)}
                        </span>
                        {isPublished ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                            <CheckCircle2 className="w-3 h-3" />
                            {tr(lang, 'منشور للولي', 'Publié', 'Published')}
                          </span>
                        ) : isSubmitted ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                            <Clock className="w-3 h-3" />
                            {tr(lang, 'مُرسل للمراجعة', 'Soumis', 'Submitted')}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                            {tr(lang, 'قيد المراجعة', 'En révision', 'Draft')}
                          </span>
                        )}
                        {!primaryLvl && card.exemptCount > 0 && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                            <ShieldOff className="w-2.5 h-2.5" />
                            <span>
                              {lang === 'ar' ? `${card.exemptCount} إعفاء` : `${card.exemptCount} disp.`}
                            </span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        {cls ? (lang === 'ar' ? cls.nameAr : cls.nameFr) : ''}
                        {primaryLvl ? ` · ${tr(lang, PRIMARY_LEVEL_META[primaryLvl].shortAr, PRIMARY_LEVEL_META[primaryLvl].shortFr, primaryLvl.toUpperCase())}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <div className="text-end me-1">
                      <p className="text-[10px] font-semibold text-slate-500">
                        {primaryLvl
                          ? tr(lang, TERM_META[activeTerm].shortAr, TERM_META[activeTerm].shortFr, TERM_META[activeTerm].en)
                          : card.hasNumeric
                          ? lang === 'ar'
                            ? `${TERM_META[activeTerm].shortAr} (م: ${card.totalCoeff})`
                            : `${TERM_META[activeTerm].shortFr} (C.${card.totalCoeff})`
                          : lang === 'ar'
                          ? 'النمط'
                          : 'Mode'}
                      </p>
                      <p className="text-base font-extrabold text-[#1E3A8A] tabular-nums">
                        {primaryLvl
                          ? primaryLvl === '1ap'
                            ? tr(lang, 'تملّك (أ–د)', 'A–D', 'Mastery')
                            : `${(pTermRes?.average ?? 0).toFixed(2)}/10`
                          : card.hasNumeric
                          ? `${card.average.toFixed(2)}/20`
                          : lang === 'ar'
                          ? 'وصفي'
                          : 'Qualitatif'}
                      </p>
                      {!primaryLvl && activeTerm === 't3' && (() => {
                        const ann = getAnnualSummary(st);
                        if (!ann?.hasNumeric) return null;
                        return (
                          <div className="space-y-0.5">
                            <p className="text-[10px] font-extrabold text-emerald-700 tabular-nums">
                              {lang === 'ar'
                                ? `السنوي: ${ann.annualAverage.toFixed(2)} (${ann.promoted ? 'ناجح' : 'دعم'})`
                                : `Annuel : ${ann.annualAverage.toFixed(2)}`}
                            </p>
                            <p className="text-[9px] font-semibold text-slate-500 tabular-nums">
                              {`T1: ${ann.t1Avg.toFixed(2)} · T2: ${ann.t2Avg.toFixed(2)} · T3: ${ann.t3Avg.toFixed(2)}`}
                            </p>
                          </div>
                        );
                      })()}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (primaryLvl && onTogglePrimaryStudentPublish) {
                          onTogglePrimaryStudentPublish(st.id, activeTerm);
                        } else {
                          onToggleStudentReportPublish?.(st.id, activeTerm);
                        }
                      }}
                      className={`h-9 px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                        isPublished
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200'
                          : 'bg-[#0D9488] text-white hover:bg-[#0F766E]'
                      }`}
                    >
                      {isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
                      <span>
                        {isPublished
                          ? tr(lang, 'منشور (سحب)', 'Publié (Masquer)', 'Published')
                          : tr(lang, 'نشر للولي', 'Publier au parent', 'Publish')}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (primaryLvl) setPrimaryReportStudent(st);
                        else setReportStudent(st);
                      }}
                      className="h-9 px-4 rounded-xl bg-[#1E3A8A] text-white text-xs font-bold hover:bg-[#172554] inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'عرض وطباعة الكشف' : 'Bulletin PDF'}</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
      )}

      <ReportCardModal
        open={!!reportStudent}
        onClose={() => setReportStudent(null)}
        student={reportStudent}
        school={school}
        classGroup={
          reportStudent ? classes.find((c) => c.id === reportStudent.classId) : undefined
        }
        reportCard={reportStudent ? getComputedCard(reportStudent) : undefined}
        annualSummary={
          reportStudent && activeTerm === 't3' ? getAnnualSummary(reportStudent) : undefined
        }
        termLabel={
          lang === 'ar'
            ? `كشف النقاط — ${TERM_META[activeTerm].ar} 2026/2027`
            : `Bulletin scolaire — ${TERM_META[activeTerm].fr} (2026/2027)`
        }
        lang={lang}
      />

      <PrimaryReportCardModal
        open={!!primaryReportStudent}
        onClose={() => setPrimaryReportStudent(null)}
        student={primaryReportStudent}
        school={school}
        classGroup={
          primaryReportStudent
            ? classes.find((c) => c.id === primaryReportStudent.classId)
            : undefined
        }
        record={
          primaryReportStudent
            ? (() => {
                const cls = classes.find((c) => c.id === primaryReportStudent.classId);
                const lvl = detectPrimaryLevelFromClass(cls) ?? '2ap';
                return (
                  primaryEvals[primaryReportStudent.id] ??
                  buildEmptyPrimaryEval(primaryReportStudent, lvl)
                );
              })()
            : null
        }
        term={activeTerm}
        tamazightEnabled={tamazightEnabled}
        lang={lang}
      />

      <AttachmentPreviewModal
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
        lang={lang}
      />
    </div>
  );
};
