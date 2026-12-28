import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeftRight,
  BellRing,
  Check,
  CheckCircle2,
  MessageCircle,
  Pencil,
  Phone,
  Printer,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type { ClassGroup, Language, PaymentStatus, Student } from '../../types';
import { formatDZD, TRANSLATIONS } from '../../i18n';
import { Avatar } from '../Avatar';
import { DocumentsDropdown, type OfficialDocType } from './DocumentsDropdown';
import { ExcelToolsBar } from './ExcelToolsBar';
import { exportRowsToExcel } from '../../utils/excel';
import { getStudentOfficialId } from '../../utils/officialIds';

interface StudentTableProps {
  students: Student[];
  classes: ClassGroup[];
  lang: Language;
  remindedIds: string[];
  onAddStudent: () => void;
  onEditStudent: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
  onTogglePayment: (studentId: string) => void;
  onOpenReceipt: (student: Student) => void;
  onSendReminder: (student: Student) => void;
  onOpenWhatsApp?: (student: Student) => void;
  onOpenTransfer?: (student: Student) => void;
  onOpenDocument?: (student: Student, docType: OfficialDocType) => void;
  onImportStudents?: (rows: Record<string, string>[]) => void;
  initialStatusFilter?: 'all' | PaymentStatus;
}

export const StudentTable: React.FC<StudentTableProps> = ({
  students,
  classes,
  lang,
  remindedIds,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  onTogglePayment,
  onOpenReceipt,
  onSendReminder,
  onOpenWhatsApp,
  onOpenTransfer,
  onOpenDocument,
  onImportStudents,
  initialStatusFilter = 'all',
}) => {
  const t = TRANSLATIONS[lang].admin.students;
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>(initialStatusFilter);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const classMap = useMemo(() => {
    const map = new Map<string, ClassGroup>();
    classes.forEach((cls) => map.set(cls.id, cls));
    return map;
  }, [classes]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((st) => {
      if (groupFilter !== 'all' && st.classId !== groupFilter) return false;
      if (statusFilter !== 'all' && st.paymentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        st.fullNameAr.toLowerCase().includes(q) ||
        st.fullNameFr.toLowerCase().includes(q) ||
        getStudentOfficialId(st).toLowerCase().includes(q) ||
        st.parentNameAr.toLowerCase().includes(q) ||
        st.parentNameFr.toLowerCase().includes(q) ||
        st.parentPhone.replace(/\s+/g, '').includes(q.replace(/\s+/g, ''))
      );
    });
  }, [students, search, groupFilter, statusFilter]);

  const resetFilters = () => {
    setSearch('');
    setGroupFilter('all');
    setStatusFilter('all');
  };

  return (
    <section className="rounded-2xl card-surface overflow-hidden">
      {/* Header & CTA */}
      <div className="p-5 sm:p-6 border-b border-slate-100 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">{t.title}</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onAddStudent}
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>{t.addBtn}</span>
          </button>
        </div>

        <ExcelToolsBar
          lang={lang}
          titleAr="قائمة التلاميذ"
          titleFr="Liste des élèves"
          expectedColumnsAr={['الرقم التعريفي', 'الاسم الكامل', 'تاريخ الميلاد', 'المستوى التربوي', 'الفوج', 'اسم ولي الأمر', 'الهاتف', 'حالة الاشتراك']}
          expectedColumnsFr={['ID Élève', 'Nom complet', 'Date de naissance', 'Niveau', 'Groupe', 'Parent', 'Téléphone', 'Statut']}
          onDownloadTemplate={() => {
            const headers =
              lang === 'ar'
                ? ['الرقم التعريفي', 'الاسم الكامل', 'تاريخ الميلاد', 'المستوى التربوي', 'الفوج', 'اسم ولي الأمر', 'الهاتف', 'حالة الاشتراك']
                : ['ID Élève', 'Nom complet', 'Date de naissance', 'Niveau', 'Groupe', 'Parent', 'Téléphone', 'Statut'];
            const sample =
              lang === 'ar'
                ? [
                    {
                      'الرقم التعريفي': 'SC-2026-099',
                      'الاسم الكامل': 'يوسف بن علي',
                      'تاريخ الميلاد': '2022-04-12',
                      'المستوى التربوي': 'القسم المتوسط (Moyenne Section) — من 3 إلى 4 سنوات',
                      'الفوج': classes[0]?.nameAr ?? 'فوج البراعم',
                      'اسم ولي الأمر': 'محمد بن علي',
                      'الهاتف': '+213 550 12 34 56',
                      'حالة الاشتراك': 'مدفوع',
                    },
                  ]
                : [
                    {
                      'ID Élève': 'SC-2026-099',
                      'Nom complet': 'Youssef Benali',
                      'Date de naissance': '2022-04-12',
                      Niveau: 'Moyenne Section — de 3 à 4 ans',
                      Groupe: classes[0]?.nameFr ?? 'Les Bourgeons',
                      Parent: 'Mohamed Benali',
                      Téléphone: '+213 550 12 34 56',
                      Statut: 'Payé',
                    },
                  ];
            exportRowsToExcel('scolify-students-template', lang === 'ar' ? 'نموذج التلاميذ' : 'Modele Eleves', sample, headers, lang === 'ar');
          }}
          onExport={() => {
            const headers =
              lang === 'ar'
                ? ['الرقم التعريفي', 'الاسم الكامل', 'تاريخ الميلاد', 'المستوى التربوي', 'الفوج', 'اسم ولي الأمر', 'الهاتف', 'حالة الاشتراك']
                : ['ID Élève', 'Nom complet', 'Date de naissance', 'Niveau', 'Groupe', 'Parent', 'Téléphone', 'Statut'];
            const rows = filteredStudents.map((st) => {
              const cls = classMap.get(st.classId);
              const bDate = st.birthDate || `${2026 - Math.max(2, st.ageYears)}-05-14`;
              const levelLabelAr = st.educationLevelAr || cls?.ageRangeAr || 'القسم المتوسط (Moyenne Section) — من 3 إلى 4 سنوات';
              const levelLabelFr = st.educationLevelFr || cls?.ageRangeFr || 'Moyenne Section — de 3 à 4 ans';
              if (lang === 'ar') {
                return {
                  'الرقم التعريفي': getStudentOfficialId(st),
                  'الاسم الكامل': st.fullNameAr,
                  'تاريخ الميلاد': bDate,
                  'المستوى التربوي': levelLabelAr,
                  'الفوج': cls?.nameAr ?? st.classId,
                  'اسم ولي الأمر': st.parentNameAr,
                  'الهاتف': st.parentPhone,
                  'حالة الاشتراك': st.paymentStatus === 'paid' ? 'مدفوع' : 'متأخر',
                };
              }
              return {
                'ID Élève': getStudentOfficialId(st),
                'Nom complet': st.fullNameFr,
                'Date de naissance': bDate,
                Niveau: levelLabelFr,
                Groupe: cls?.nameFr ?? st.classId,
                Parent: st.parentNameFr,
                Téléphone: st.parentPhone,
                Statut: st.paymentStatus === 'paid' ? 'Payé' : 'En retard',
              };
            });
            exportRowsToExcel('scolify-students-export', lang === 'ar' ? 'التلاميذ' : 'Eleves', rows, headers, lang === 'ar');
          }}
          onConfirmImport={(rows) => {
            onImportStudents?.(rows);
          }}
        />
      </div>

      {/* Filters toolbar */}
      <div className="px-5 sm:px-6 py-4 bg-slate-50/80 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full h-10 ps-10 pe-3.5 rounded-xl border border-[#E2E8F0] bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0D9488] outline-none transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label={t.filterGroup}
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="h-10 px-3.5 rounded-xl border border-[#E2E8F0] bg-white text-sm font-medium text-slate-700 focus:border-[#0D9488] outline-none"
          >
            <option value="all">{TRANSLATIONS[lang].all} — {t.filterGroup}</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {lang === 'ar' ? cls.nameAr : cls.nameFr}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70">
            {(['all', 'paid', 'overdue'] as const).map((st) => {
              const active = statusFilter === st;
              const label =
                st === 'all' ? TRANSLATIONS[lang].all : st === 'paid' ? t.paid : t.overdue;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                    active
                      ? 'bg-[#1E3A8A] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Empty state */}
      {filteredStudents.length === 0 ? (
        <div className="py-14 px-6 text-center">
          <p className="text-base font-bold text-slate-800">{t.emptyTitle}</p>
          <p className="text-sm text-slate-500 mt-1">{t.emptySubtitle}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 h-10 px-4 rounded-xl bg-slate-100 text-slate-800 text-sm font-semibold hover:bg-slate-200 transition-colors"
          >
            {t.resetFilters}
          </button>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-white text-slate-500 text-xs font-semibold">
                  <th className="py-3.5 px-6 text-start">{t.columns.student}</th>
                  <th className="py-3.5 px-4 text-start">{t.columns.group}</th>
                  <th className="py-3.5 px-4 text-start">{t.columns.parent}</th>
                  <th className="py-3.5 px-4 text-end">{t.columns.fee}</th>
                  <th className="py-3.5 px-4 text-center">{t.columns.status}</th>
                  <th className="py-3.5 px-6 text-end">{t.columns.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student) => {
                  const cls = classMap.get(student.classId);
                  const displayName = lang === 'ar' ? student.fullNameAr : student.fullNameFr;
                  const parentName = lang === 'ar' ? student.parentNameAr : student.parentNameFr;
                  const groupName = cls ? (lang === 'ar' ? cls.nameAr : cls.nameFr) : student.classId;
                  const isPaid = student.paymentStatus === 'paid';
                  const confirming = pendingDeleteId === student.id;
                  const wasReminded = remindedIds.includes(student.id);

                  return (
                    <tr
                      key={student.id}
                      className={`transition-colors ${
                        isPaid ? 'hover:bg-slate-50/80' : 'bg-[#FFFBEB]/40 hover:bg-[#FFFBEB]/70'
                      }`}
                    >
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={displayName}
                            src={student.avatarUrl}
                            size="sm"
                            tone={cls?.accentColor ?? 'teal'}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="font-bold text-slate-900 truncate">{displayName}</p>
                              <span
                                dir="ltr"
                                className="px-1.5 py-0.5 rounded bg-[#1E3A8A]/10 text-[#1E3A8A] font-mono text-[10px] font-bold shrink-0"
                              >
                                {getStudentOfficialId(student)}
                              </span>
                              {student.allergiesAr && (
                                <span
                                  title={lang === 'ar' ? student.allergiesAr : student.allergiesFr ?? student.allergiesAr}
                                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-red-500/12 text-red-700 text-[10px] font-bold shrink-0"
                                >
                                  <AlertTriangle className="w-2.5 h-2.5" />
                                  <span>{lang === 'ar' ? student.allergiesAr : student.allergiesFr ?? student.allergiesAr}</span>
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 truncate">
                              {student.ageYears} {t.yearsOld} · {lang === 'ar' ? student.wilayaAr : student.wilayaFr}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-800 whitespace-nowrap">{groupName}</p>
                        {cls && (
                          <p className="text-xs text-slate-500 whitespace-nowrap">
                            {lang === 'ar' ? cls.teacherAr : cls.teacherFr}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-800 whitespace-nowrap">{parentName}</p>
                        <p
                          dir="ltr"
                          className="text-xs text-slate-500 tabular-nums whitespace-nowrap text-start"
                        >
                          {student.parentPhone}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-end font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatDZD(student.monthlyFee, lang)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => onTogglePayment(student.id)}
                          title={isPaid ? t.toggleToOverdue : t.toggleToPaid}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                            isPaid
                              ? 'bg-[#0D9488]/12 text-[#0F766E] hover:bg-[#0D9488]/22'
                              : 'bg-red-500/10 text-red-700 hover:bg-red-500/18'
                          }`}
                        >
                          {isPaid ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{isPaid ? t.paid : t.overdue}</span>
                        </button>
                      </td>
                      <td className="py-3.5 px-6 text-end">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {confirming ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteStudent(student.id);
                                  setPendingDeleteId(null);
                                }}
                                className="h-8 px-2.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors flex items-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>{TRANSLATIONS[lang].confirm}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(null)}
                                className="h-8 w-8 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center"
                                aria-label={TRANSLATIONS[lang].cancel}
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <>
                              {isPaid ? (
                                <button
                                  type="button"
                                  onClick={() => onOpenReceipt(student)}
                                  className="h-8 px-2.5 rounded-lg border border-[#0D9488]/30 bg-[#F0FDFA] text-[#0F766E] hover:bg-[#0D9488] hover:text-white text-xs font-bold transition-colors flex items-center gap-1 whitespace-nowrap"
                                >
                                  <Printer className="w-3.5 h-3.5 shrink-0" />
                                  <span>{t.printReceiptBtn}</span>
                                </button>
                              ) : (
                                <>
                                  {onOpenWhatsApp ? (
                                    <button
                                      type="button"
                                      onClick={() => onOpenWhatsApp(student)}
                                      className={`h-8 px-2.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 whitespace-nowrap ${
                                        wasReminded
                                          ? 'bg-slate-100 text-slate-600 border border-slate-200'
                                          : 'bg-emerald-500/12 text-emerald-800 border border-emerald-300/60 hover:bg-emerald-600 hover:text-white'
                                      }`}
                                    >
                                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                                      <span>
                                        {wasReminded
                                          ? t.reminderSentBadge
                                          : lang === 'ar'
                                          ? 'تذكير واتساب'
                                          : 'WhatsApp'}
                                      </span>
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => onSendReminder(student)}
                                      className={`h-8 px-2.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 whitespace-nowrap ${
                                        wasReminded
                                          ? 'bg-slate-100 text-slate-600 border border-slate-200'
                                          : 'bg-[#F59E0B]/15 text-[#92400E] border border-[#F59E0B]/35 hover:bg-[#F59E0B] hover:text-slate-950'
                                      }`}
                                    >
                                      {wasReminded ? (
                                        <Check className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
                                      ) : (
                                        <BellRing className="w-3.5 h-3.5 shrink-0" />
                                      )}
                                      <span>{wasReminded ? t.reminderSentBadge : t.reminderBtn}</span>
                                    </button>
                                  )}
                                </>
                              )}

                              {onOpenDocument && (
                                <DocumentsDropdown
                                  kind="student"
                                  lang={lang}
                                  onSelect={(docType) => onOpenDocument(student, docType)}
                                />
                              )}
                              {onOpenTransfer && (
                                <button
                                  type="button"
                                  onClick={() => onOpenTransfer(student)}
                                  title={lang === 'ar' ? 'تحويل التلميذ' : 'Transférer l’élève'}
                                  className="h-8 w-8 rounded-lg text-slate-500 hover:text-[#0D9488] hover:bg-[#0D9488]/10 transition-colors flex items-center justify-center"
                                  aria-label={lang === 'ar' ? 'تحويل التلميذ' : 'Transférer'}
                                >
                                  <ArrowLeftRight className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onEditStudent(student)}
                                className="h-8 w-8 rounded-lg text-slate-500 hover:text-[#1E3A8A] hover:bg-[#1E3A8A]/8 transition-colors flex items-center justify-center"
                                aria-label={TRANSLATIONS[lang].edit}
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(student.id)}
                                className="h-8 w-8 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors flex items-center justify-center"
                                aria-label={TRANSLATIONS[lang].delete}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile & Tablet cards */}
          <div className="lg:hidden divide-y divide-slate-100">
            {filteredStudents.map((student) => {
              const cls = classMap.get(student.classId);
              const displayName = lang === 'ar' ? student.fullNameAr : student.fullNameFr;
              const parentName = lang === 'ar' ? student.parentNameAr : student.parentNameFr;
              const groupName = cls ? (lang === 'ar' ? cls.nameAr : cls.nameFr) : student.classId;
              const isPaid = student.paymentStatus === 'paid';
              const confirming = pendingDeleteId === student.id;
              const wasReminded = remindedIds.includes(student.id);

              return (
                <div
                  key={student.id}
                  className={`p-4 space-y-3 ${!isPaid ? 'bg-[#FFFBEB]/40' : 'bg-white'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        name={displayName}
                        src={student.avatarUrl}
                        size="md"
                        tone={cls?.accentColor ?? 'teal'}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-bold text-slate-900 truncate">{displayName}</p>
                          <span
                            dir="ltr"
                            className="px-1.5 py-0.5 rounded bg-[#1E3A8A]/10 text-[#1E3A8A] font-mono text-[10px] font-bold shrink-0"
                          >
                            {getStudentOfficialId(student)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 truncate">
                          {groupName} · {student.ageYears} {t.yearsOld}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onTogglePayment(student.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold shrink-0 ${
                        isPaid
                          ? 'bg-[#0D9488]/12 text-[#0F766E]'
                          : 'bg-red-500/10 text-red-700'
                      }`}
                    >
                      {isPaid ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5" />
                      )}
                      <span>{isPaid ? t.paid : t.overdue}</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-medium text-slate-700 truncate">{parentName}</p>
                      <p dir="ltr" className="flex items-center gap-1 text-slate-500 tabular-nums text-start">
                        <Phone className="w-3 h-3 shrink-0" />
                        <span>{student.parentPhone}</span>
                      </p>
                    </div>
                    <p className="font-extrabold text-sm text-[#1E3A8A] tabular-nums shrink-0">
                      {formatDZD(student.monthlyFee, lang)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {isPaid ? (
                      <button
                        type="button"
                        onClick={() => onOpenReceipt(student)}
                        className="h-9 px-3.5 rounded-xl border border-[#0D9488]/30 bg-[#F0FDFA] text-[#0F766E] text-xs font-bold flex items-center gap-1.5"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{t.printReceiptBtn}</span>
                      </button>
                    ) : onOpenWhatsApp ? (
                      <button
                        type="button"
                        onClick={() => onOpenWhatsApp(student)}
                        className="h-9 px-3.5 rounded-xl bg-emerald-500/15 text-emerald-800 border border-emerald-300/60 text-xs font-bold flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{wasReminded ? t.reminderSentBadge : lang === 'ar' ? 'تذكير واتساب' : 'WhatsApp'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSendReminder(student)}
                        className={`h-9 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                          wasReminded
                            ? 'bg-slate-100 text-slate-600 border border-slate-200'
                            : 'bg-[#F59E0B]/20 text-[#92400E]'
                        }`}
                      >
                        {wasReminded ? (
                          <Check className="w-3.5 h-3.5 text-[#0D9488]" />
                        ) : (
                          <BellRing className="w-3.5 h-3.5" />
                        )}
                        <span>{wasReminded ? t.reminderSentBadge : t.reminderBtn}</span>
                      </button>
                    )}

                    <div className="flex items-center gap-1.5">
                      {confirming ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteStudent(student.id);
                              setPendingDeleteId(null);
                            }}
                            className="h-9 px-3 rounded-lg bg-red-600 text-white text-xs font-semibold"
                          >
                            {TRANSLATIONS[lang].confirm}
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            className="h-9 px-3 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
                          >
                            {TRANSLATIONS[lang].cancel}
                          </button>
                        </>
                      ) : (
                        <>
                          {onOpenDocument && (
                            <DocumentsDropdown
                              kind="student"
                              lang={lang}
                              compact
                              onSelect={(docType) => onOpenDocument(student, docType)}
                            />
                          )}
                          {onOpenTransfer && (
                            <button
                              type="button"
                              onClick={() => onOpenTransfer(student)}
                              className="h-9 w-9 rounded-lg border border-slate-200 text-[#0F766E] hover:bg-[#F0FDFA] flex items-center justify-center"
                              aria-label={lang === 'ar' ? 'تحويل التلميذ' : 'Transférer'}
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditStudent(student)}
                            className="h-9 w-9 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center justify-center"
                            aria-label={TRANSLATIONS[lang].edit}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(student.id)}
                            className="h-9 w-9 rounded-lg border border-slate-200 text-red-600 hover:bg-red-50 flex items-center justify-center"
                            aria-label={TRANSLATIONS[lang].delete}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer count */}
          <div className="px-5 sm:px-6 py-3 bg-slate-50/70 border-t border-slate-100 text-xs text-slate-500 font-medium">
            {t.countShown.replace('{count}', String(filteredStudents.length))}
          </div>
        </>
      )}
    </section>
  );
};
