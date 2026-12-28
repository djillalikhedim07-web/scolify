import React, { useMemo, useState } from 'react';
import { Award, BookOpen, Calendar, Plus, Printer, ShieldOff, Trash2 } from 'lucide-react';
import type {
  ClassGroup,
  CurriculumSubject,
  GradeEntry,
  HomeworkAttachment,
  HomeworkItem,
  Language,
  PublishedClassMeta,
  School,
  Student,
  SubjectExemption,
  TermKey,
} from '../../types';
import { formatShortDate } from '../../i18n';
import { computeAnnualSummary, computeReportCard, TERM_META } from '../../utils/pedagogy';
import { Avatar } from '../Avatar';
import { ReportCardModal } from '../ReportCardModal';
import {
  AttachmentChips,
  AttachmentPreviewModal,
  HomeworkAttachmentUploader,
} from '../HomeworkAttachments';
import { ExcelToolsBar } from './ExcelToolsBar';
import { exportRowsToExcel } from '../../utils/excel';
import { getStudentOfficialId } from '../../utils/officialIds';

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

  const selectedClassId = classes.some((c) => c.id === classId)
    ? classId
    : classes[0]?.id ?? '';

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
            </div>
          </div>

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
          {students.map((st) => {
            const cls = classes.find((c) => c.id === st.classId);
            const card = getComputedCard(st);
            const published = publishedClasses[st.classId];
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
                      {published && (
                        <span className="px-2 py-0.5 rounded-full bg-[#0D9488]/12 text-[#0F766E] text-[10px] font-bold">
                          {lang === 'ar' ? 'منشور' : 'Publié'}
                        </span>
                      )}
                      {card.exemptCount > 0 && (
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
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-end">
                    <p className="text-[10px] font-semibold text-slate-500">
                      {card.hasNumeric
                        ? lang === 'ar'
                          ? `${TERM_META[activeTerm].shortAr} (م: ${card.totalCoeff})`
                          : `${TERM_META[activeTerm].shortFr} (C.${card.totalCoeff})`
                        : lang === 'ar'
                        ? 'النمط'
                        : 'Mode'}
                    </p>
                    <p className="text-base font-extrabold text-[#1E3A8A] tabular-nums">
                      {card.hasNumeric
                        ? `${card.average.toFixed(2)}/20`
                        : lang === 'ar'
                        ? 'وصفي'
                        : 'Qualitatif'}
                    </p>
                    {activeTerm === 't3' && (() => {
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
                    onClick={() => setReportStudent(st)}
                    className="h-9 px-4 rounded-xl bg-[#1E3A8A] text-white text-xs font-bold hover:bg-[#172554] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'عرض وطباعة الكشف' : 'Bulletin PDF'}</span>
                  </button>
                </div>
              </div>
            );
          })}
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

      <AttachmentPreviewModal
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
        lang={lang}
      />
    </div>
  );
};
