import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookMarked,
  Calendar,
  Edit3,
  Lock,
  LockOpen,
  Plus,
  ShieldOff,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ClassGroup,
  CurriculumSubject,
  EvaluationMode,
  GradeLockConfig,
  Language,
  Student,
  SubjectExemption,
} from '../../types';
import { EVALUATION_MODE_META } from '../../utils/pedagogy';
import { Avatar } from '../Avatar';

interface CurriculumPanelProps {
  classes: ClassGroup[];
  students: Student[];
  subjects: CurriculumSubject[];
  exemptions: SubjectExemption[];
  lang: Language;
  onSaveSubject: (
    data: Omit<CurriculumSubject, 'id' | 'schoolId' | 'order'>,
    editingId?: string
  ) => void;
  onReorderSubject: (subjectId: string, direction: 'up' | 'down') => void;
  onDeleteSubject: (subjectId: string) => void;
  onAddExemption: (studentId: string, subjectId: string, reasonAr: string, reasonFr: string) => void;
  onRemoveExemption: (exemptionId: string) => void;
  gradeLockConfig?: GradeLockConfig;
  onUpdateGradeLock?: (next: GradeLockConfig) => void;
}

const EXEMPTION_REASON_PRESETS = [
  { ar: 'شهادة طبية (ربو تحسسي)', fr: 'Certificat médical (asthme)' },
  { ar: 'حالة صحية خاصة ومؤقتة', fr: 'Raison médicale temporaire' },
  { ar: 'قرار بيداغوجي من الإدارة', fr: 'Décision pédagogique' },
  { ar: 'إعفاء بطلب رسمي من ولي الأمر', fr: 'Demande écrite du parent' },
];

export const CurriculumPanel: React.FC<CurriculumPanelProps> = ({
  classes,
  students,
  subjects,
  exemptions,
  lang,
  onSaveSubject,
  onReorderSubject,
  onDeleteSubject,
  onAddExemption,
  onRemoveExemption,
  gradeLockConfig,
  onUpdateGradeLock,
}) => {
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id ?? '');
  const [formOpen, setFormOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<CurriculumSubject | null>(null);

  // Subject form state
  const [nameAr, setNameAr] = useState('');
  const [nameFr, setNameFr] = useState('');
  const [coefficient, setCoefficient] = useState('2');
  const [evaluationMode, setEvaluationMode] = useState<EvaluationMode>('numeric20');

  // Exemption form state
  const [exemptStudentId, setExemptStudentId] = useState('');
  const [exemptSubjectId, setExemptSubjectId] = useState('');
  const [exemptReason, setExemptReason] = useState(EXEMPTION_REASON_PRESETS[0].ar);

  const activeClassId = classes.some((c) => c.id === selectedClassId)
    ? selectedClassId
    : classes[0]?.id ?? '';

  const classSubjects = useMemo(
    () =>
      subjects
        .filter((s) => s.classId === activeClassId)
        .sort((a, b) => a.order - b.order),
    [subjects, activeClassId]
  );

  const classStudents = useMemo(
    () => students.filter((s) => s.classId === activeClassId),
    [students, activeClassId]
  );

  const classExemptions = useMemo(() => {
    const subjectIds = new Set(classSubjects.map((s) => s.id));
    const studentIds = new Set(classStudents.map((s) => s.id));
    return exemptions.filter((e) => subjectIds.has(e.subjectId) && studentIds.has(e.studentId));
  }, [exemptions, classSubjects, classStudents]);

  const numericCoeffTotal = useMemo(
    () =>
      classSubjects
        .filter((s) => s.evaluationMode !== 'qualitative')
        .reduce((sum, s) => sum + s.coefficient, 0),
    [classSubjects]
  );

  const qualitativeCount = classSubjects.filter((s) => s.evaluationMode === 'qualitative').length;

  const openAddModal = () => {
    setEditingSubject(null);
    setNameAr('');
    setNameFr('');
    setCoefficient('2');
    setEvaluationMode('numeric20');
    setFormOpen(true);
  };

  const openEditModal = (subj: CurriculumSubject) => {
    setEditingSubject(subj);
    setNameAr(subj.nameAr);
    setNameFr(subj.nameFr);
    setCoefficient(String(subj.coefficient));
    setEvaluationMode(subj.evaluationMode);
    setFormOpen(true);
  };

  const handleSubmitSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim() && !nameFr.trim()) return;
    onSaveSubject(
      {
        classId: activeClassId,
        nameAr: nameAr.trim() || nameFr.trim(),
        nameFr: nameFr.trim() || nameAr.trim(),
        coefficient: Math.max(1, Math.min(6, Number(coefficient) || 1)),
        evaluationMode,
      },
      editingSubject?.id
    );
    setFormOpen(false);
  };

  const handleSubmitExemption = (e: React.FormEvent) => {
    e.preventDefault();
    const stId = exemptStudentId || classStudents[0]?.id;
    const sbId = exemptSubjectId || classSubjects[0]?.id;
    if (!stId || !sbId || !exemptReason.trim()) return;
    const matchedPreset = EXEMPTION_REASON_PRESETS.find(
      (p) => p.ar === exemptReason || p.fr === exemptReason
    );
    onAddExemption(
      stId,
      sbId,
      matchedPreset?.ar ?? exemptReason.trim(),
      matchedPreset?.fr ?? exemptReason.trim()
    );
  };

  const inputClass =
    'w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 outline-none focus:bg-white focus:border-[#0D9488]';

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Header & Class Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {lang === 'ar'
              ? 'إدارة المواد والأنشطة البيداغوجية والمعاملات'
              : 'Programme, matières & coefficients'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {lang === 'ar'
              ? 'تظهر التعديلات فوراً في دفتر حجز النقاط للمربية وفي كشوف النقاط عند ولي الأمر.'
              : 'Synchronisé en direct avec le carnet de notes et les bulletins parents.'}
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="h-11 px-5 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] inline-flex items-center justify-center gap-2 shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{lang === 'ar' ? 'إضافة مادة / نشاط' : 'Ajouter une matière'}</span>
        </button>
      </div>

      {/* Admin Grade Entry Lock & Deadline Control */}
      {gradeLockConfig && onUpdateGradeLock && (
        <section
          className={`rounded-2xl border p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors ${
            gradeLockConfig.locked
              ? 'bg-red-50/80 border-red-200'
              : 'bg-gradient-to-l from-[#0D9488]/8 via-white to-[#1E3A8A]/5 border-[#0D9488]/30'
          }`}
        >
          <div className="flex items-start gap-3">
            <span
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                gradeLockConfig.locked
                  ? 'bg-red-600 text-white'
                  : 'bg-[#0D9488] text-white'
              }`}
            >
              {gradeLockConfig.locked ? (
                <Lock className="w-5 h-5" />
              ) : (
                <LockOpen className="w-5 h-5" />
              )}
            </span>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                {lang === 'ar'
                  ? 'التحكم في فترة حجز النقاط (فتح / غلق)'
                  : 'Contrôle de la saisie des notes'}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {gradeLockConfig.locked
                  ? lang === 'ar'
                    ? 'الفترة مغلقة حالياً — لا يمكن للمربيات تعديل أو استيراد النقاط.'
                    : 'Saisie verrouillée — les éducatrices ne peuvent plus modifier les notes.'
                  : lang === 'ar'
                  ? 'الفترة مفتوحة — يظهر شريط تذكير متحرك للمربيات بالموعد النهائي.'
                  : 'Saisie ouverte — une bannière animée rappelle la date limite aux éducatrices.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 bg-white px-3 py-2 rounded-xl border border-slate-200">
              <Calendar className="w-4 h-4 text-[#0D9488]" />
              <span>{lang === 'ar' ? 'آخر أجل:' : 'Date limite :'}</span>
              <input
                type="date"
                dir="ltr"
                value={gradeLockConfig.deadlineDate}
                onChange={(e) =>
                  onUpdateGradeLock({
                    ...gradeLockConfig,
                    deadlineDate: e.target.value,
                  })
                }
                className="font-mono text-xs font-bold text-[#1E3A8A] outline-none bg-transparent"
              />
            </label>

            <button
              type="button"
              onClick={() =>
                onUpdateGradeLock({
                  ...gradeLockConfig,
                  locked: !gradeLockConfig.locked,
                })
              }
              className={`h-10 px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition-colors shadow-xs ${
                gradeLockConfig.locked
                  ? 'bg-[#0D9488] text-white hover:bg-[#0F766E]'
                  : 'bg-red-600 text-white hover:bg-red-700'
              }`}
            >
              {gradeLockConfig.locked ? (
                <>
                  <LockOpen className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'فتح حجز النقاط' : 'Ouvrir la saisie'}</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'غلق حجز النقاط' : 'Verrouiller'}</span>
                </>
              )}
            </button>
          </div>
        </section>
      )}

      {/* Class picker tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {classes.map((cls) => {
          const active = cls.id === activeClassId;
          const count = subjects.filter((s) => s.classId === cls.id).length;
          return (
            <button
              key={cls.id}
              type="button"
              onClick={() => {
                setSelectedClassId(cls.id);
                setExemptStudentId('');
                setExemptSubjectId('');
              }}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap shrink-0 border transition-all ${
                active
                  ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#1E3A8A]/40'
              }`}
            >
              <span>{lang === 'ar' ? cls.nameAr : cls.nameFr}</span>
              <span className={`ms-1.5 text-xs tabular-nums ${active ? 'text-blue-200' : 'text-slate-400'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Compact KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl card-surface p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {lang === 'ar' ? 'إجمالي المواد والأنشطة' : 'Matières configurées'}
            </p>
            <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">
              {classSubjects.length}
            </p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center">
            <BookMarked className="w-5 h-5" />
          </span>
        </div>

        <div className="rounded-2xl card-surface p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {lang === 'ar' ? 'مجموع المعاملات العددية' : 'Total coefficients chiffrés'}
            </p>
            <p className="text-2xl font-extrabold text-[#0D9488] tabular-nums mt-0.5">
              {numericCoeffTotal}
            </p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-[#0D9488]/12 text-[#0D9488] flex items-center justify-center">
            <SlidersHorizontal className="w-5 h-5" />
          </span>
        </div>

        <div className="rounded-2xl card-surface p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {lang === 'ar' ? 'الأنشطة الوصفية / الإعفاءات' : 'Qualitatives / Dispenses'}
            </p>
            <p className="text-2xl font-extrabold text-[#D97706] tabular-nums mt-0.5">
              {qualitativeCount} / {classExemptions.length}
            </p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-[#F59E0B]/15 text-[#D97706] flex items-center justify-center">
            <ShieldOff className="w-5 h-5" />
          </span>
        </div>
      </div>

      {/* Subjects List with Reorder / Edit / Delete */}
      <section className="rounded-2xl card-surface overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900">
            {lang === 'ar' ? 'قائمة المواد وترتيبها في الكشف' : 'Ordre des matières sur le bulletin'}
          </h3>
          <span className="text-xs font-semibold text-slate-500">
            {lang === 'ar' ? 'استخدم الأسهم لإعادة الترتيب' : 'Réordonner avec les flèches'}
          </span>
        </div>

        {classSubjects.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            {lang === 'ar'
              ? 'لا توجد مواد مضافة لهذا الفوج بعد. اضغط على "إضافة مادة / نشاط".'
              : 'Aucune matière configurée pour cette classe.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {classSubjects.map((subj, idx) => {
              const modeMeta = EVALUATION_MODE_META[subj.evaluationMode];
              return (
                <div
                  key={subj.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 text-xs font-extrabold flex items-center justify-center tabular-nums shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-slate-900 truncate">
                        {lang === 'ar' ? subj.nameAr : subj.nameFr}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {lang === 'ar' ? subj.nameFr : subj.nameAr}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="px-2.5 py-1 rounded-lg bg-[#1E3A8A]/10 text-[#1E3A8A] text-xs font-extrabold tabular-nums">
                      {lang === 'ar' ? `المعامل: ${subj.coefficient}` : `Coeff. ${subj.coefficient}`}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                        subj.evaluationMode === 'qualitative'
                          ? 'bg-[#F59E0B]/15 text-[#92400E]'
                          : 'bg-[#0D9488]/12 text-[#0F766E]'
                      }`}
                    >
                      {lang === 'ar' ? modeMeta.ar : modeMeta.fr}
                    </span>

                    <div className="flex items-center gap-1 ms-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onReorderSubject(subj.id, 'up')}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                        aria-label={lang === 'ar' ? 'نقل للأعلى' : 'Monter'}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === classSubjects.length - 1}
                        onClick={() => onReorderSubject(subj.id, 'down')}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                        aria-label={lang === 'ar' ? 'نقل للأسفل' : 'Descendre'}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(subj)}
                        className="p-1.5 rounded-lg border border-slate-200 text-[#1E3A8A] hover:bg-[#1E3A8A]/10"
                        aria-label={lang === 'ar' ? 'تعديل' : 'Modifier'}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSubject(subj.id)}
                        className="p-1.5 rounded-lg border border-slate-200 text-red-600 hover:bg-red-50"
                        aria-label={lang === 'ar' ? 'حذف' : 'Supprimer'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Student Subject Exemption Manager */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSubmitExemption}
          className="xl:col-span-5 rounded-2xl card-surface p-5 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#F59E0B]/15 text-[#D97706] flex items-center justify-center">
              <ShieldOff className="w-4.5 h-4.5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {lang === 'ar' ? 'نظام الإعفاء من المواد' : 'Gestion des dispenses'}
              </h3>
              <p className="text-xs text-slate-500">
                {lang === 'ar'
                  ? 'تُستثنى المادة المعفاة تلقائياً من حساب المعدل الفصلي'
                  : 'Automatiquement exclue du calcul de la moyenne'}
              </p>
            </div>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">
              {lang === 'ar' ? 'التلميذ(ة)' : 'Élève'}
            </span>
            <select
              value={exemptStudentId || classStudents[0]?.id || ''}
              onChange={(e) => setExemptStudentId(e.target.value)}
              className={inputClass}
            >
              {classStudents.map((st) => (
                <option key={st.id} value={st.id}>
                  {lang === 'ar' ? st.fullNameAr : st.fullNameFr}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">
              {lang === 'ar' ? 'المادة / النشاط' : 'Matière'}
            </span>
            <select
              value={exemptSubjectId || classSubjects[0]?.id || ''}
              onChange={(e) => setExemptSubjectId(e.target.value)}
              className={inputClass}
            >
              {classSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {lang === 'ar' ? s.nameAr : s.nameFr}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              {lang === 'ar' ? 'سبب الإعفاء *' : 'Motif de dispense *'}
            </label>
            <input
              required
              value={exemptReason}
              onChange={(e) => setExemptReason(e.target.value)}
              className={inputClass}
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {EXEMPTION_REASON_PRESETS.map((p) => (
                <button
                  key={p.ar}
                  type="button"
                  onClick={() => setExemptReason(lang === 'ar' ? p.ar : p.fr)}
                  className="px-2 py-1 rounded-lg bg-slate-100 text-[11px] font-semibold text-slate-600 hover:bg-amber-50 hover:text-amber-800 transition-colors"
                >
                  {lang === 'ar' ? p.ar : p.fr}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={classStudents.length === 0 || classSubjects.length === 0}
            className="w-full h-10 rounded-xl bg-[#F59E0B] text-slate-950 text-xs font-extrabold hover:bg-[#D97706] hover:text-white transition-colors disabled:opacity-40"
          >
            {lang === 'ar' ? 'تسجيل إعفاء للتلميذ' : 'Enregistrer la dispense'}
          </button>
        </form>

        <div className="xl:col-span-7 rounded-2xl card-surface overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900">
              {lang === 'ar' ? 'الإعفاءات النشطة في هذا الفوج' : 'Dispenses actives dans la classe'}
            </h3>
          </div>
          {classExemptions.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              {lang === 'ar' ? 'لا توجد إعفاءات مسجلة حالياً في هذا الفوج.' : 'Aucune dispense active.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {classExemptions.map((ex) => {
                const st = students.find((s) => s.id === ex.studentId);
                const subj = subjects.find((s) => s.id === ex.subjectId);
                const stName = st ? (lang === 'ar' ? st.fullNameAr : st.fullNameFr) : ex.studentId;
                return (
                  <div
                    key={ex.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={stName} src={st?.avatarUrl} size="sm" tone="amber" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-slate-900 truncate">{stName}</p>
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold">
                            {lang === 'ar' ? 'مُعفى' : 'Dispensé'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 truncate">
                          {subj ? (lang === 'ar' ? subj.nameAr : subj.nameFr) : ''} ·{' '}
                          <span className="text-slate-500">
                            {lang === 'ar' ? ex.reasonAr : ex.reasonFr}
                          </span>
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveExemption(ex.id)}
                      className="h-8 px-3 rounded-lg border border-slate-200 text-xs font-bold text-red-600 hover:bg-red-50 shrink-0"
                    >
                      {lang === 'ar' ? 'إلغاء' : 'Retirer'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Add / Edit Subject Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4 animate-fade-in"
          onClick={() => setFormOpen(false)}
        >
          <form
            onSubmit={handleSubmitSubject}
            className="w-full max-w-md rounded-3xl bg-white shadow-2xl border border-slate-200 p-6 space-y-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingSubject
                  ? lang === 'ar'
                    ? 'تعديل المادة / النشاط'
                    : 'Modifier la matière'
                  : lang === 'ar'
                  ? 'إضافة مادة / نشاط بيداغوجي'
                  : 'Nouvelle matière / activité'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">
                {lang === 'ar' ? 'اسم المادة بالعربية *' : 'Nom en arabe *'}
              </span>
              <input
                required
                dir="rtl"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder="مثال: التربية الفنية والرسم"
                className={inputClass}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">
                {lang === 'ar' ? 'اسم المادة بالفرنسية' : 'Nom en français'}
              </span>
              <input
                dir="ltr"
                value={nameFr}
                onChange={(e) => setNameFr(e.target.value)}
                placeholder="Ex : Arts & Dessin"
                className={inputClass}
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  {lang === 'ar' ? 'المعامل (الوزن)' : 'Coefficient'}
                </span>
                <input
                  type="number"
                  min={1}
                  max={6}
                  dir="ltr"
                  value={coefficient}
                  onChange={(e) => setCoefficient(e.target.value)}
                  className={`${inputClass} tabular-nums`}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  {lang === 'ar' ? 'طريقة التقييم' : "Mode d'évaluation"}
                </span>
                <select
                  value={evaluationMode}
                  onChange={(e) => setEvaluationMode(e.target.value as EvaluationMode)}
                  className={inputClass}
                >
                  <option value="numeric20">{EVALUATION_MODE_META.numeric20[lang]}</option>
                  <option value="numeric10">{EVALUATION_MODE_META.numeric10[lang]}</option>
                  <option value="qualitative">{EVALUATION_MODE_META.qualitative[lang]}</option>
                </select>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="h-10 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                {lang === 'ar' ? 'إلغاء' : 'Annuler'}
              </button>
              <button
                type="submit"
                className="h-10 px-6 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E]"
              >
                {lang === 'ar' ? 'حفظ المادة' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
