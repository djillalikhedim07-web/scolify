import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, History, ShieldOff, X } from 'lucide-react';
import type {
  ClassGroup,
  CurriculumSubject,
  Language,
  PaymentStatus,
  School,
  Student,
  SubjectExemption,
  TransferRecord,
} from '../../types';
import { formatShortDate, TRANSLATIONS } from '../../i18n';
import { getStudentOfficialId } from '../../utils/officialIds';
import {
  ALGERIAN_EDUCATION_LEVELS,
  findLevelByLabel,
  getAllowedLevelsForStage,
  getSchoolStageScope,
  inferLevelFromAge,
} from '../../data/educationLevels';

interface StudentModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (
    data: Omit<Student, 'id' | 'schoolId' | 'attendance' | 'checkInTime' | 'enrollmentDate'>,
    editingId?: string
  ) => void;
  editingStudent: Student | null;
  school?: School;
  classes: ClassGroup[];
  lang: Language;
  transferHistory?: TransferRecord[];
  onOpenTransfer?: (student: Student) => void;
  curriculumSubjects?: CurriculumSubject[];
  exemptions?: SubjectExemption[];
  onAddExemption?: (studentId: string, subjectId: string, reasonAr: string, reasonFr: string) => void;
  onRemoveExemption?: (exemptionId: string) => void;
}

export const StudentModal: React.FC<StudentModalProps> = ({
  open,
  onClose,
  onSave,
  editingStudent,
  school,
  classes,
  lang,
  transferHistory = [],
  onOpenTransfer,
  curriculumSubjects = [],
  exemptions = [],
  onAddExemption,
  onRemoveExemption,
}) => {
  const allowedLevels = getAllowedLevelsForStage(getSchoolStageScope(school));
  const t = TRANSLATIONS[lang].admin.students.modal;
  const stT = TRANSLATIONS[lang].admin.students;

  const [fullNameAr, setFullNameAr] = useState('');
  const [fullNameFr, setFullNameFr] = useState('');
  const [ageYears, setAgeYears] = useState('4');
  const [classId, setClassId] = useState(classes[0]?.id ?? '');
  const [parentNameAr, setParentNameAr] = useState('');
  const [parentNameFr, setParentNameFr] = useState('');
  const [parentPhone, setParentPhone] = useState('+213 ');
  const [parentEmail, setParentEmail] = useState('');
  const [monthlyFee, setMonthlyFee] = useState('12000');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('paid');
  const [wilayaAr, setWilayaAr] = useState('الجزائر العاصمة');
  const [allergiesAr, setAllergiesAr] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [educationLevelAr, setEducationLevelAr] = useState(allowedLevels.defaultLevel.ar);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingStudent) {
      setFullNameAr(editingStudent.fullNameAr);
      setFullNameFr(editingStudent.fullNameFr);
      setAgeYears(String(editingStudent.ageYears));
      setClassId(editingStudent.classId);
      setParentNameAr(editingStudent.parentNameAr);
      setParentNameFr(editingStudent.parentNameFr);
      setParentPhone(editingStudent.parentPhone);
      setParentEmail(editingStudent.parentEmail);
      setMonthlyFee(String(editingStudent.monthlyFee));
      setPaymentStatus(editingStudent.paymentStatus);
      setWilayaAr(editingStudent.wilayaAr);
      setAllergiesAr(editingStudent.allergiesAr ?? '');
      setBirthDate(editingStudent.birthDate ?? '');
      setEducationLevelAr(
        editingStudent.educationLevelAr || inferLevelFromAge(editingStudent.ageYears).ar
      );
    } else {
      const firstClass = classes[0];
      setFullNameAr('');
      setFullNameFr('');
      setAgeYears(String(allowedLevels.defaultLevel.defaultAge));
      setClassId(firstClass?.id ?? '');
      setParentNameAr('');
      setParentNameFr('');
      setParentPhone('+213 55');
      setParentEmail('');
      setMonthlyFee(String(firstClass?.monthlyFee ?? 12000));
      setPaymentStatus('paid');
      setWilayaAr('حيدرة، الجزائر');
      setAllergiesAr('');
      setBirthDate('');
      setEducationLevelAr(allowedLevels.defaultLevel.ar);
    }
  }, [open, editingStudent, classes, school?.educationalStage]);

  if (!open) return null;

  const handleGroupChange = (nextClassId: string) => {
    setClassId(nextClassId);
    const matched = classes.find((c) => c.id === nextClassId);
    if (matched && !editingStudent) {
      setMonthlyFee(String(matched.monthlyFee));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const arName = fullNameAr.trim();
    const frName = fullNameFr.trim();
    const pAr = parentNameAr.trim();
    const pFr = parentNameFr.trim();
    const phone = parentPhone.trim();

    if ((!arName && !frName) || (!pAr && !pFr) || !phone) {
      setError(t.requiredError);
      return;
    }

    onSave(
      {
        fullNameAr: arName || frName,
        fullNameFr: frName || arName,
        ageYears: Math.max(1, Math.min(12, Number(ageYears) || 4)),
        classId,
        parentNameAr: pAr || pFr,
        parentNameFr: pFr || pAr,
        parentPhone: phone,
        parentEmail: parentEmail.trim() || 'parent@scolify.dz',
        monthlyFee: Math.max(1000, Number(monthlyFee) || 12000),
        paymentStatus,
        lastPaymentDate:
          paymentStatus === 'paid'
            ? editingStudent?.lastPaymentDate ?? new Date().toISOString().slice(0, 10)
            : editingStudent?.lastPaymentDate ?? '2026-11-01',
        avatarUrl: editingStudent?.avatarUrl,
        allergiesAr: allergiesAr.trim() || undefined,
        allergiesFr: allergiesAr.trim() || undefined,
        birthDate: birthDate.trim() || undefined,
        schoolIdCode: editingStudent?.schoolIdCode,
        wilayaAr: wilayaAr.trim() || 'الجزائر',
        wilayaFr: wilayaAr.trim() || 'Alger',
        educationLevelAr,
        educationLevelFr: findLevelByLabel(educationLevelAr)?.fr ?? educationLevelAr,
      },
      editingStudent?.id
    );
    onClose();
  };

  const inputClass =
    'w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D9488] transition-colors outline-none';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4 no-print"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 sm:px-6 py-4 bg-white border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <h3 className="text-lg font-bold text-slate-900">
              {editingStudent ? t.editTitle : t.addTitle}
            </h3>
            {editingStudent && (
              <span
                dir="ltr"
                className="px-2.5 py-0.5 rounded-lg bg-[#1E3A8A]/10 text-[#1E3A8A] border border-[#1E3A8A]/20 font-mono text-[11px] font-extrabold"
              >
                {getStudentOfficialId(editingStudent)}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -m-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label={TRANSLATIONS[lang].close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          {error && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs font-semibold text-amber-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">{t.fullNameAr} *</span>
              <input
                type="text"
                dir="rtl"
                value={fullNameAr}
                onChange={(e) => setFullNameAr(e.target.value)}
                placeholder="مثال: أمير بن عيسى"
                className={inputClass}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">{t.fullNameFr}</span>
              <input
                type="text"
                dir="ltr"
                value={fullNameFr}
                onChange={(e) => setFullNameFr(e.target.value)}
                placeholder="Ex: Amir Benaisa"
                className={inputClass}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">{t.group}</span>
              <select
                value={classId}
                onChange={(e) => handleGroupChange(e.target.value)}
                className={inputClass}
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {lang === 'ar' ? cls.nameAr : cls.nameFr}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">{t.age}</span>
              <input
                type="number"
                min={1}
                max={12}
                value={ageYears}
                onChange={(e) => setAgeYears(e.target.value)}
                className={`${inputClass} tabular-nums`}
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-semibold text-slate-700">
                {lang === 'ar' ? 'المستوى التربوي الرسمي (الجزائر)' : 'Niveau éducatif officiel'}
              </span>
              <select
                value={educationLevelAr}
                onChange={(e) => {
                  setEducationLevelAr(e.target.value);
                  const lvl = ALGERIAN_EDUCATION_LEVELS.find((l) => l.ar === e.target.value);
                  if (lvl && !editingStudent) {
                    setAgeYears(String(lvl.defaultAge));
                  }
                }}
                className={inputClass}
              >
                {allowedLevels.allowKindergarten && (
                  <optgroup label={lang === 'ar' ? 'أقسام رياض الأطفال والتحضيري' : 'Crèche & Préscolaire'}>
                    {allowedLevels.kindergarten.map((l) => (
                      <option key={l.id} value={l.ar}>
                        {lang === 'ar' ? l.ar : l.fr}
                      </option>
                    ))}
                  </optgroup>
                )}
                {allowedLevels.allowPrimary && (
                  <optgroup label={lang === 'ar' ? 'الطور الابتدائي (1AP–5AP)' : 'Cycle Primaire (1AP–5AP)'}>
                    {allowedLevels.primary.map((l) => (
                      <option key={l.id} value={l.ar}>
                        {lang === 'ar' ? l.ar : l.fr}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">{t.parentNameAr} *</span>
              <input
                type="text"
                dir="rtl"
                value={parentNameAr}
                onChange={(e) => setParentNameAr(e.target.value)}
                placeholder="مثال: كريم بن عيسى"
                className={inputClass}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">{t.parentNameFr}</span>
              <input
                type="text"
                dir="ltr"
                value={parentNameFr}
                onChange={(e) => setParentNameFr(e.target.value)}
                placeholder="Ex: Karim Benaisa"
                className={inputClass}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">{t.phone} *</span>
              <input
                type="tel"
                dir="ltr"
                value={parentPhone}
                onChange={(e) => setParentPhone(e.target.value)}
                placeholder="+213 554 21 89 03"
                className={`${inputClass} tabular-nums`}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">{t.fee}</span>
              <input
                type="number"
                step={500}
                min={1000}
                dir="ltr"
                value={monthlyFee}
                onChange={(e) => setMonthlyFee(e.target.value)}
                className={`${inputClass} tabular-nums`}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">{t.email}</span>
              <input
                type="email"
                dir="ltr"
                value={parentEmail}
                onChange={(e) => setParentEmail(e.target.value)}
                placeholder="parent@algerie.dz"
                className={inputClass}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">{t.status}</span>
              <div className="grid grid-cols-2 gap-2 h-11">
                <button
                  type="button"
                  onClick={() => setPaymentStatus('paid')}
                  className={`rounded-xl text-sm font-semibold border transition-colors ${
                    paymentStatus === 'paid'
                      ? 'bg-[#0D9488] text-white border-[#0D9488]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {stT.paid}
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentStatus('overdue')}
                  className={`rounded-xl text-sm font-semibold border transition-colors ${
                    paymentStatus === 'overdue'
                      ? 'bg-[#F59E0B] text-slate-950 border-[#F59E0B]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {stT.overdue}
                </button>
              </div>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                {lang === 'ar' ? 'تاريخ الميلاد' : 'Date de naissance'}
              </span>
              <input
                type="date"
                dir="ltr"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className={`${inputClass} tabular-nums`}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">{t.allergies}</span>
              <input
                type="text"
                value={allergiesAr}
                onChange={(e) => setAllergiesAr(e.target.value)}
                className={inputClass}
              />
            </label>
          </div>

          {/* Subject Exemptions inside Student Profile */}
          {editingStudent && curriculumSubjects.length > 0 && onAddExemption && onRemoveExemption && (
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <ShieldOff className="w-3.5 h-3.5 text-[#D97706]" />
                <span>
                  {lang === 'ar'
                    ? 'الإعفاء من المواد (مُعفى من حساب المعدل)'
                    : 'Dispenses de matières (exclues de la moyenne)'}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {curriculumSubjects
                  .filter((s) => s.classId === editingStudent.classId)
                  .sort((a, b) => a.order - b.order)
                  .map((subj) => {
                    const activeEx = exemptions.find(
                      (e) => e.studentId === editingStudent.id && e.subjectId === subj.id
                    );
                    return (
                      <button
                        key={subj.id}
                        type="button"
                        onClick={() => {
                          if (activeEx) {
                            onRemoveExemption(activeEx.id);
                          } else {
                            onAddExemption(
                              editingStudent.id,
                              subj.id,
                              'شهادة طبية / قرار الإدارة',
                              'Certificat médical / Décision'
                            );
                          }
                        }}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all inline-flex items-center gap-1.5 ${
                          activeEx
                            ? 'bg-amber-100 border-amber-300 text-amber-900'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-amber-300'
                        }`}
                      >
                        {activeEx && <ShieldOff className="w-3 h-3" />}
                        <span>{lang === 'ar' ? subj.nameAr : subj.nameFr}</span>
                        <span className="opacity-75">
                          {activeEx ? (lang === 'ar' ? '(مُعفى)' : '(Dispensé)') : ''}
                        </span>
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Transfer History Log inside Student Profile */}
          {editingStudent && (
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <History className="w-3.5 h-3.5 text-[#1E3A8A]" />
                  <span>
                    {lang === 'ar'
                      ? 'سجل التحويلات (المؤسسات والأفواج)'
                      : 'Historique des transferts'}
                  </span>
                </span>
                {onOpenTransfer && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenTransfer(editingStudent);
                    }}
                    className="h-8 px-3 rounded-lg bg-[#0D9488]/12 text-[#0F766E] hover:bg-[#0D9488] hover:text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                  >
                    <ArrowLeftRight className="w-3 h-3" />
                    <span>{lang === 'ar' ? 'تحويل التلميذ' : 'Transférer'}</span>
                  </button>
                )}
              </div>

              {transferHistory.length === 0 ? (
                <p className="text-xs text-slate-500 rounded-xl bg-slate-50 px-3 py-2.5">
                  {lang === 'ar'
                    ? 'لا توجد تحويلات مسجلة لهذا التلميذ بعد.'
                    : 'Aucun transfert enregistré pour cet élève.'}
                </p>
              ) : (
                <ol className="relative space-y-2.5 before:absolute before:top-2.5 before:bottom-2.5 before:start-2.5 before:w-0.5 before:bg-slate-200">
                  {transferHistory.map((rec) => (
                    <li key={rec.id} className="relative ps-7 text-xs">
                      <span
                        className={`absolute start-1 top-1.5 w-3.5 h-3.5 rounded-full ring-2 ring-white ${
                          rec.type === 'inter' ? 'bg-[#1E3A8A]' : 'bg-[#0D9488]'
                        }`}
                      />
                      <div className="rounded-xl bg-slate-50 border border-slate-200/70 px-3 py-2">
                        <div className="flex items-center justify-between gap-2 font-bold text-slate-800">
                          <span>
                            {rec.type === 'inter'
                              ? `${lang === 'ar' ? rec.fromSchoolNameAr : rec.fromSchoolNameFr} → ${
                                  lang === 'ar' ? rec.toSchoolNameAr : rec.toSchoolNameFr
                                }`
                              : `${lang === 'ar' ? rec.fromClassNameAr : rec.fromClassNameFr} → ${
                                  lang === 'ar' ? rec.toClassNameAr : rec.toClassNameFr
                                }`}
                          </span>
                          <span className="text-[10px] text-slate-500 tabular-nums shrink-0">
                            {formatShortDate(rec.date, lang)}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {lang === 'ar' ? rec.reasonAr : rec.reasonFr}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              {TRANSLATIONS[lang].cancel}
            </button>
            <button
              type="submit"
              className="h-11 px-6 rounded-xl bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#172B69] transition-colors"
            >
              {TRANSLATIONS[lang].save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
