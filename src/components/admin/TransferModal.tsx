import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  CheckCircle2,
  History,
  Printer,
  X,
} from 'lucide-react';
import type {
  ClassGroup,
  Language,
  School,
  Student,
  TransferRecord,
  TransferType,
} from '../../types';
import { formatShortDate } from '../../i18n';
import { TODAY_ISO } from '../../data/initialData';
import { Avatar } from '../Avatar';

interface TransferModalProps {
  open: boolean;
  onClose: () => void;
  student: Student | null;
  activeSchool: School;
  schools: School[];
  allClasses: ClassGroup[];
  allStudents: Student[];
  history: TransferRecord[];
  lang: Language;
  onExecuteTransfer: (
    payload: Omit<TransferRecord, 'id' | 'certificateNumber'>,
    generateCertificate: boolean
  ) => TransferRecord;
  onPrintCertificate: (student: Student, record: TransferRecord) => void;
}

const INTRA_REASONS = [
  { ar: 'تطور المستوى العمري', fr: 'Évolution du niveau' },
  { ar: 'طلب ولي الأمر', fr: 'Demande du parent' },
  { ar: 'توازن الأفواج والطاقة الاستيعابية', fr: 'Équilibrage des effectifs' },
  { ar: 'اندماج بيداغوجي أفضل', fr: 'Meilleure intégration pédagogique' },
];

const INTER_REASONS = [
  { ar: 'تغيير مقر السكن', fr: 'Changement de domicile' },
  { ar: 'انتقال عائلي لولاية أخرى', fr: 'Déménagement familial' },
  { ar: 'رغبة الولي في القرب الجغرافي', fr: 'Proximité géographique' },
  { ar: 'التحاق بأخ / أخت في مؤسسة أخرى', fr: 'Regroupement de fratrie' },
];

export const TransferModal: React.FC<TransferModalProps> = ({
  open,
  onClose,
  student,
  activeSchool,
  schools,
  allClasses,
  allStudents,
  history,
  lang,
  onExecuteTransfer,
  onPrintCertificate,
}) => {
  const [mode, setMode] = useState<'form' | 'history'>('form');
  const [transferType, setTransferType] = useState<TransferType>('intra');
  const [targetClassId, setTargetClassId] = useState('');
  const [isExternal, setIsExternal] = useState(false);
  const [targetSchoolId, setTargetSchoolId] = useState('');
  const [externalSchoolName, setExternalSchoolName] = useState('');
  const [reasonAr, setReasonAr] = useState(INTRA_REASONS[0].ar);
  const [date, setDate] = useState(TODAY_ISO);
  const [lastRecord, setLastRecord] = useState<TransferRecord | null>(null);

  const sameSchoolClasses = useMemo(
    () =>
      allClasses.filter(
        (c) =>
          c.schoolId === activeSchool.id &&
          !c.archived &&
          c.id !== student?.classId
      ),
    [allClasses, activeSchool.id, student?.classId]
  );

  const otherSchools = useMemo(
    () => schools.filter((s) => s.id !== activeSchool.id),
    [schools, activeSchool.id]
  );

  const destSchoolClasses = useMemo(
    () =>
      allClasses.filter((c) => c.schoolId === targetSchoolId && !c.archived),
    [allClasses, targetSchoolId]
  );

  useEffect(() => {
    if (!open || !student) return;
    setMode('form');
    setTransferType('intra');
    setTargetClassId(sameSchoolClasses[0]?.id ?? '');
    setIsExternal(false);
    const firstOther = otherSchools[0];
    setTargetSchoolId(firstOther?.id ?? '');
    setExternalSchoolName('');
    setReasonAr(INTRA_REASONS[0].ar);
    setDate(TODAY_ISO);
    setLastRecord(null);
  }, [open, student, sameSchoolClasses, otherSchools]);

  if (!open || !student) return null;

  const currentClass = allClasses.find((c) => c.id === student.classId);
  const studentName = lang === 'ar' ? student.fullNameAr : student.fullNameFr;
  const studentHistory = history.filter((r) => r.studentId === student.id);

  const handleTypeChange = (nextType: TransferType) => {
    setTransferType(nextType);
    if (nextType === 'intra') {
      setTargetClassId(sameSchoolClasses[0]?.id ?? '');
      setReasonAr(INTRA_REASONS[0].ar);
    } else {
      const destClasses = allClasses.filter(
        (c) => c.schoolId === targetSchoolId && !c.archived
      );
      setTargetClassId(destClasses[0]?.id ?? '');
      setReasonAr(INTER_REASONS[0].ar);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const reasons = transferType === 'intra' ? INTRA_REASONS : INTER_REASONS;
    const matchedReason = reasons.find((r) => r.ar === reasonAr);
    const finalReasonFr = matchedReason?.fr ?? reasonAr;

    if (transferType === 'intra') {
      const targetCls = allClasses.find((c) => c.id === targetClassId);
      if (!targetCls) return;
      const rec = onExecuteTransfer(
        {
          studentId: student.id,
          type: 'intra',
          date,
          fromSchoolId: activeSchool.id,
          fromSchoolNameAr: activeSchool.nameAr,
          fromSchoolNameFr: activeSchool.nameFr,
          fromClassId: student.classId,
          fromClassNameAr: currentClass?.nameAr ?? student.classId,
          fromClassNameFr: currentClass?.nameFr ?? student.classId,
          toSchoolId: activeSchool.id,
          toSchoolNameAr: activeSchool.nameAr,
          toSchoolNameFr: activeSchool.nameFr,
          toClassId: targetCls.id,
          toClassNameAr: targetCls.nameAr,
          toClassNameFr: targetCls.nameFr,
          isExternal: false,
          reasonAr: reasonAr.trim() || INTRA_REASONS[0].ar,
          reasonFr: finalReasonFr,
        },
        false
      );
      setLastRecord(rec);
    } else {
      if (isExternal) {
        if (!externalSchoolName.trim()) return;
        const rec = onExecuteTransfer(
          {
            studentId: student.id,
            type: 'inter',
            date,
            fromSchoolId: activeSchool.id,
            fromSchoolNameAr: activeSchool.nameAr,
            fromSchoolNameFr: activeSchool.nameFr,
            fromClassId: student.classId,
            fromClassNameAr: currentClass?.nameAr ?? student.classId,
            fromClassNameFr: currentClass?.nameFr ?? student.classId,
            toSchoolNameAr: externalSchoolName.trim(),
            toSchoolNameFr: externalSchoolName.trim(),
            isExternal: true,
            reasonAr: reasonAr.trim() || INTER_REASONS[0].ar,
            reasonFr: finalReasonFr,
          },
          true
        );
        setLastRecord(rec);
      } else {
        const destSch = schools.find((s) => s.id === targetSchoolId);
        if (!destSch) return;
        const targetCls =
          allClasses.find((c) => c.id === targetClassId && c.schoolId === destSch.id) ??
          destSchoolClasses[0];
        const rec = onExecuteTransfer(
          {
            studentId: student.id,
            type: 'inter',
            date,
            fromSchoolId: activeSchool.id,
            fromSchoolNameAr: activeSchool.nameAr,
            fromSchoolNameFr: activeSchool.nameFr,
            fromClassId: student.classId,
            fromClassNameAr: currentClass?.nameAr ?? student.classId,
            fromClassNameFr: currentClass?.nameFr ?? student.classId,
            toSchoolId: destSch.id,
            toSchoolNameAr: destSch.nameAr,
            toSchoolNameFr: destSch.nameFr,
            toClassId: targetCls?.id,
            toClassNameAr: targetCls?.nameAr,
            toClassNameFr: targetCls?.nameFr,
            isExternal: false,
            reasonAr: reasonAr.trim() || INTER_REASONS[0].ar,
            reasonFr: finalReasonFr,
          },
          true
        );
        setLastRecord(rec);
      }
    }
  };

  const inputClass =
    'w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 outline-none focus:bg-white focus:border-[#0D9488]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar
              name={studentName}
              src={student.avatarUrl}
              size="md"
              tone={currentClass?.accentColor ?? 'teal'}
            />
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
                {lang === 'ar' ? `تحويل التلميذ: ${studentName}` : `Transférer : ${studentName}`}
              </h3>
              <p className="text-xs text-slate-500 truncate">
                {lang === 'ar' ? activeSchool.shortNameAr : activeSchool.shortNameFr} ·{' '}
                {currentClass ? (lang === 'ar' ? currentClass.nameAr : currentClass.nameFr) : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-tab bar: Form vs History */}
        <div className="px-6 pt-3 flex items-center gap-2 border-b border-slate-100">
          <button
            type="button"
            onClick={() => setMode('form')}
            className={`pb-2.5 px-2 text-xs sm:text-sm font-bold border-b-2 transition-colors inline-flex items-center gap-1.5 ${
              mode === 'form'
                ? 'border-[#1E3A8A] text-[#1E3A8A]'
                : 'border-transparent text-slate-500'
            }`}
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>{lang === 'ar' ? 'إجراء تحويل' : 'Nouveau transfert'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('history')}
            className={`pb-2.5 px-2 text-xs sm:text-sm font-bold border-b-2 transition-colors inline-flex items-center gap-1.5 ${
              mode === 'history'
                ? 'border-[#1E3A8A] text-[#1E3A8A]'
                : 'border-transparent text-slate-500'
            }`}
          >
            <History className="w-4 h-4" />
            <span>
              {lang === 'ar'
                ? `سجل التحويلات (${studentHistory.length})`
                : `Historique (${studentHistory.length})`}
            </span>
          </button>
        </div>

        {mode === 'history' ? (
          <div className="p-6 space-y-4">
            {studentHistory.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">
                {lang === 'ar'
                  ? 'لا توجد تحويلات سابقة مسجلة لهذا التلميذ.'
                  : 'Aucun transfert enregistré pour cet élève.'}
              </p>
            ) : (
              <ol className="relative space-y-4 before:absolute before:top-3 before:bottom-3 before:start-3.5 before:w-0.5 before:bg-slate-200">
                {studentHistory.map((rec) => (
                  <li key={rec.id} className="relative ps-9">
                    <span
                      className={`absolute start-1 top-1 w-5 h-5 rounded-full ring-4 ring-white ${
                        rec.type === 'inter' ? 'bg-[#1E3A8A]' : 'bg-[#0D9488]'
                      }`}
                    />
                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-extrabold text-slate-900">
                          {rec.type === 'inter'
                            ? lang === 'ar'
                              ? 'تحويل بين المؤسسات'
                              : 'Transfert inter-écoles'
                            : lang === 'ar'
                            ? 'تحويل داخلي بين الأفواج'
                            : 'Transfert interne'}
                        </span>
                        <span className="text-slate-500 tabular-nums font-medium">
                          {formatShortDate(rec.date, lang)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700">
                        {rec.type === 'inter'
                          ? `${lang === 'ar' ? rec.fromSchoolNameAr : rec.fromSchoolNameFr} → ${
                              lang === 'ar' ? rec.toSchoolNameAr : rec.toSchoolNameFr
                            }`
                          : `${lang === 'ar' ? rec.fromClassNameAr : rec.fromClassNameFr} → ${
                              lang === 'ar' ? rec.toClassNameAr : rec.toClassNameFr
                            }`}
                      </p>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <p className="text-[11px] text-slate-500">
                          {lang === 'ar' ? rec.reasonAr : rec.reasonFr}
                        </p>
                        {rec.type === 'inter' && (
                          <button
                            type="button"
                            onClick={() => onPrintCertificate(student, rec)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F766E] hover:underline shrink-0"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>{lang === 'ar' ? 'شهادة التحويل' : 'Certificat'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        ) : lastRecord ? (
          <div className="p-7 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#0D9488]/12 text-[#0D9488] mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h4 className="text-lg font-extrabold text-slate-900">
              {lang === 'ar' ? 'تم تنفيذ التحويل بنجاح!' : 'Transfert effectué avec succès !'}
            </h4>
            <p className="text-sm text-slate-600">
              {lastRecord.type === 'inter'
                ? lang === 'ar'
                  ? `تم تحويل ${studentName} إلى ${lastRecord.toSchoolNameAr} وتوثيق العملية في السجل.`
                  : `${studentName} a été transféré vers ${lastRecord.toSchoolNameFr}.`
                : lang === 'ar'
                ? `تم نقل ${studentName} إلى ${lastRecord.toClassNameAr}.`
                : `${studentName} a été transféré dans ${lastRecord.toClassNameFr}.`}
            </p>
            <div className="flex flex-wrap justify-center gap-2.5 pt-2">
              {lastRecord.type === 'inter' && (
                <button
                  type="button"
                  onClick={() => onPrintCertificate(student, lastRecord)}
                  className="h-11 px-5 rounded-xl bg-[#1E3A8A] text-white text-sm font-bold hover:bg-[#172554] inline-flex items-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>
                    {lang === 'ar'
                      ? 'طباعة شهادة التحويل'
                      : 'Imprimer Certificat de Transfert'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="h-11 px-5 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E]"
              >
                {lang === 'ar' ? 'تم' : 'Terminer'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Transfer type selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleTypeChange('intra')}
                className={`p-3.5 rounded-2xl border text-start transition-all ${
                  transferType === 'intra'
                    ? 'border-[#0D9488] bg-[#F0FDFA] ring-1 ring-[#0D9488]'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <ArrowLeftRight className="w-4 h-4 text-[#0D9488]" />
                  <span>
                    {lang === 'ar' ? 'تحويل بين الأفواج' : 'Transfert interne'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  {lang === 'ar' ? 'داخل نفس المؤسسة' : 'Vers un autre groupe'}
                </p>
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('inter')}
                className={`p-3.5 rounded-2xl border text-start transition-all ${
                  transferType === 'inter'
                    ? 'border-[#1E3A8A] bg-[#EFF6FF] ring-1 ring-[#1E3A8A]'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <Building2 className="w-4 h-4 text-[#1E3A8A]" />
                  <span>
                    {lang === 'ar' ? 'تحويل لمؤسسة أخرى' : 'Inter-écoles'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  {lang === 'ar'
                    ? 'مع شهادة تحويل رسمية PDF'
                    : 'Avec certificat PDF'}
                </p>
              </button>
            </div>

            {transferType === 'intra' ? (
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">
                  {lang === 'ar' ? 'الفوج الجديد المستهدف *' : 'Groupe de destination *'}
                </span>
                {sameSchoolClasses.length === 0 ? (
                  <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl">
                    {lang === 'ar'
                      ? 'لا يوجد فوج آخر نشط في هذه المؤسسة. أضف فوجاً جديداً أولاً.'
                      : 'Aucun autre groupe actif dans cette école.'}
                  </p>
                ) : (
                  <select
                    required
                    value={targetClassId}
                    onChange={(e) => setTargetClassId(e.target.value)}
                    className={inputClass}
                  >
                    {sameSchoolClasses.map((cls) => {
                      const count = allStudents.filter((s) => s.classId === cls.id).length;
                      return (
                        <option key={cls.id} value={cls.id}>
                          {lang === 'ar' ? cls.nameAr : cls.nameFr} ({count}/{cls.capacity})
                        </option>
                      );
                    })}
                  </select>
                )}
              </label>
            ) : (
              <div className="space-y-3.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsExternal(false)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                      !isExternal
                        ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {lang === 'ar' ? 'مؤسسة ضمن شبكة Scolify' : 'Réseau Scolify'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsExternal(true)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                      isExternal
                        ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {lang === 'ar' ? 'مؤسسة خارجية' : 'École externe'}
                  </button>
                </div>

                {isExternal ? (
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-700">
                      {lang === 'ar' ? 'اسم المؤسسة الخارجية *' : "Nom de l'école externe *"}
                    </span>
                    <input
                      required
                      value={externalSchoolName}
                      onChange={(e) => setExternalSchoolName(e.target.value)}
                      placeholder={
                        lang === 'ar'
                          ? 'مثال: مدرسة النور الخاصة — قسنطينة'
                          : 'Ex : École En-Nour — Constantine'
                      }
                      className={inputClass}
                    />
                  </label>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-700">
                        {lang === 'ar' ? 'المؤسسة المستقبِلة *' : 'École de destination *'}
                      </span>
                      <select
                        required
                        value={targetSchoolId}
                        onChange={(e) => {
                          setTargetSchoolId(e.target.value);
                          const nextClasses = allClasses.filter(
                            (c) => c.schoolId === e.target.value && !c.archived
                          );
                          setTargetClassId(nextClasses[0]?.id ?? '');
                        }}
                        className={inputClass}
                      >
                        {otherSchools.map((s) => (
                          <option key={s.id} value={s.id}>
                            {lang === 'ar' ? s.nameAr : s.nameFr}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-700">
                        {lang === 'ar' ? 'الفوج في المؤسسة الجديدة' : 'Groupe cible'}
                      </span>
                      <select
                        value={targetClassId}
                        onChange={(e) => setTargetClassId(e.target.value)}
                        className={inputClass}
                      >
                        {destSchoolClasses.map((cls) => (
                          <option key={cls.id} value={cls.id}>
                            {lang === 'ar' ? cls.nameAr : cls.nameFr}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  {lang === 'ar' ? 'سبب التحويل' : 'Motif du transfert'}
                </span>
                <select
                  value={reasonAr}
                  onChange={(e) => setReasonAr(e.target.value)}
                  className={inputClass}
                >
                  {(transferType === 'intra' ? INTRA_REASONS : INTER_REASONS).map((r) => (
                    <option key={r.ar} value={r.ar}>
                      {lang === 'ar' ? r.ar : r.fr}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  {lang === 'ar' ? 'تاريخ التحويل' : 'Date du transfert'}
                </span>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={`${inputClass} tabular-nums`}
                />
              </label>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="h-11 px-5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {lang === 'ar' ? 'إلغاء' : 'Annuler'}
              </button>
              <button
                type="submit"
                disabled={transferType === 'intra' && sameSchoolClasses.length === 0}
                className="h-11 px-6 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] disabled:opacity-50 inline-flex items-center gap-2 transition-colors"
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span>
                  {transferType === 'inter'
                    ? lang === 'ar'
                      ? 'تأكيد وإصدار شهادة تحويل'
                      : 'Transférer & générer certificat'
                    : lang === 'ar'
                    ? 'تأكيد التحويل'
                    : 'Confirmer le transfert'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
