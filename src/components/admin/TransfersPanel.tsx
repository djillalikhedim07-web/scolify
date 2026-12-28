import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  FileCheck2,
  Printer,
  Search,
  Send,
} from 'lucide-react';
import type {
  ClassGroup,
  Language,
  School,
  Student,
  TransferRecord,
} from '../../types';
import { formatShortDate } from '../../i18n';
import { Avatar } from '../Avatar';
import { ExcelToolsBar } from './ExcelToolsBar';
import { exportRowsToExcel } from '../../utils/excel';
import { getStudentOfficialId } from '../../utils/officialIds';

interface TransfersPanelProps {
  activeSchool: School;
  students: Student[];
  allStudents: Student[];
  classes: ClassGroup[];
  transfers: TransferRecord[];
  lang: Language;
  onOpenTransfer: (student: Student) => void;
  onPrintCertificate: (student: Student, record: TransferRecord) => void;
  onImportTransfers?: (rows: Record<string, string>[]) => void;
}

export const TransfersPanel: React.FC<TransfersPanelProps> = ({
  activeSchool,
  students,
  allStudents,
  classes,
  transfers,
  lang,
  onOpenTransfer,
  onPrintCertificate,
  onImportTransfers,
}) => {
  const [typeFilter, setTypeFilter] = useState<'all' | 'intra' | 'inter'>('all');
  const [search, setSearch] = useState('');
  const [pickedStudentId, setPickedStudentId] = useState(students[0]?.id ?? '');

  const schoolTransfers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transfers.filter((tr) => {
      const belongs =
        tr.fromSchoolId === activeSchool.id || tr.toSchoolId === activeSchool.id;
      if (!belongs) return false;
      if (typeFilter !== 'all' && tr.type !== typeFilter) return false;
      if (!q) return true;
      const st = allStudents.find((s) => s.id === tr.studentId);
      const stName = st
        ? `${st.fullNameAr} ${st.fullNameFr} ${getStudentOfficialId(st)}`.toLowerCase()
        : '';
      return (
        stName.includes(q) ||
        tr.fromClassNameAr.toLowerCase().includes(q) ||
        tr.toSchoolNameAr.toLowerCase().includes(q) ||
        (tr.certificateNumber ?? '').toLowerCase().includes(q)
      );
    });
  }, [transfers, activeSchool.id, typeFilter, search, allStudents]);

  const counts = useMemo(() => {
    const relevant = transfers.filter(
      (tr) =>
        tr.fromSchoolId === activeSchool.id || tr.toSchoolId === activeSchool.id
    );
    return {
      total: relevant.length,
      intra: relevant.filter((r) => r.type === 'intra').length,
      inter: relevant.filter((r) => r.type === 'inter').length,
    };
  }, [transfers, activeSchool.id]);

  const selectedStudent =
    students.find((s) => s.id === pickedStudentId) ?? students[0];

  return (
    <div className="space-y-5 animate-slide-up">
      {/* KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl card-surface p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {lang === 'ar' ? 'إجمالي التحويلات' : 'Total transferts'}
            </p>
            <p className="text-2xl font-extrabold text-[#1E3A8A] tabular-nums mt-1">
              {counts.total}
            </p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center">
            <ArrowLeftRight className="w-5 h-5" />
          </span>
        </div>

        <div className="rounded-2xl card-surface p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {lang === 'ar' ? 'تحويل بين الأفواج (داخلي)' : 'Transferts internes'}
            </p>
            <p className="text-2xl font-extrabold text-[#0D9488] tabular-nums mt-1">
              {counts.intra}
            </p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-[#0D9488]/12 text-[#0D9488] flex items-center justify-center">
            <Send className="w-5 h-5" />
          </span>
        </div>

        <div className="rounded-2xl card-surface p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {lang === 'ar' ? 'تحويل بين المؤسسات (خارجي)' : 'Transferts inter-écoles'}
            </p>
            <p className="text-2xl font-extrabold text-[#D97706] tabular-nums mt-1">
              {counts.inter}
            </p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-[#F59E0B]/15 text-[#D97706] flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </span>
        </div>
      </div>

      {/* Quick Start Transfer Card */}
      <section className="rounded-2xl card-surface p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">
            {lang === 'ar'
              ? 'إجراء تحويل جديد وإصدار شهادة تحويل'
              : 'Nouveau transfert & certificat officiel'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'ar'
              ? 'اختر التلميذ لنقله إلى فوج آخر أو إلى مؤسسة أخرى مع حفظ السجل وإصدار شهادة قابلة للطباعة.'
              : "Sélectionnez un élève pour un transfert interne ou inter-écoles avec certificat PDF."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedStudent?.id ?? ''}
            onChange={(e) => setPickedStudentId(e.target.value)}
            className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 min-w-[200px]"
          >
            {students.map((st) => {
              const cls = classes.find((c) => c.id === st.classId);
              return (
                <option key={st.id} value={st.id}>
                  {lang === 'ar' ? st.fullNameAr : st.fullNameFr}
                  {cls ? ` — ${lang === 'ar' ? cls.nameAr : cls.nameFr}` : ''}
                </option>
              );
            })}
          </select>
          <button
            type="button"
            disabled={!selectedStudent}
            onClick={() => selectedStudent && onOpenTransfer(selectedStudent)}
            className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors disabled:opacity-50"
          >
            <ArrowLeftRight className="w-4 h-4 shrink-0" />
            <span>{lang === 'ar' ? 'تحويل التلميذ' : 'Transférer'}</span>
          </button>
        </div>
      </section>

      {/* Transfer History Table */}
      <section className="rounded-2xl card-surface overflow-hidden">
        <div className="p-5 border-b border-slate-100 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-base font-bold text-slate-900">
              {lang === 'ar' ? 'سجل التحويلات والشهادات' : 'Historique des transferts'}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={lang === 'ar' ? 'بحث...' : 'Rechercher...'}
                  className="h-9 ps-8 pe-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 w-44"
                />
              </div>
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80">
                {(
                  [
                    { id: 'all', ar: 'الكل', fr: 'Tous' },
                    { id: 'intra', ar: 'داخلي', fr: 'Interne' },
                    { id: 'inter', ar: 'خارجي', fr: 'Externe' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTypeFilter(f.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                      typeFilter === f.id
                        ? 'bg-[#1E3A8A] text-white shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {lang === 'ar' ? f.ar : f.fr}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <ExcelToolsBar
            lang={lang}
            titleAr="أرشيف تحويلات التلاميذ"
            titleFr="Archive des transferts"
            expectedColumnsAr={['الرقم التعريفي', 'اسم التلميذ', 'نوع التحويل', 'من فوج / مؤسسة', 'إلى فوج / مؤسسة', 'تاريخ التحويل', 'السبب', 'رقم الشهادة']}
            expectedColumnsFr={['ID Élève', 'Élève', 'Type', 'Origine', 'Destination', 'Date', 'Motif', 'N° Certificat']}
            onDownloadTemplate={() => {
              const headers =
                lang === 'ar'
                  ? ['الرقم التعريفي', 'اسم التلميذ', 'نوع التحويل', 'من فوج / مؤسسة', 'إلى فوج / مؤسسة', 'تاريخ التحويل', 'السبب', 'رقم الشهادة']
                  : ['ID Élève', 'Élève', 'Type', 'Origine', 'Destination', 'Date', 'Motif', 'N° Certificat'];
              const sample =
                lang === 'ar'
                  ? [
                      {
                        'الرقم التعريفي': students[0] ? getStudentOfficialId(students[0]) : 'SC-2026-001',
                        'اسم التلميذ': students[0]?.fullNameAr ?? 'آدم بن علي',
                        'نوع التحويل': 'داخلي',
                        'من فوج / مؤسسة': classes[0]?.nameAr ?? 'فوج البراعم',
                        'إلى فوج / مؤسسة': classes[1]?.nameAr ?? 'فوج التحضيري',
                        'تاريخ التحويل': '2026-12-10',
                        'السبب': 'انتقال مرحلي حسب العمر',
                        'رقم الشهادة': 'TR-2026-009',
                      },
                    ]
                  : [
                      {
                        'ID Élève': students[0] ? getStudentOfficialId(students[0]) : 'SC-2026-001',
                        Élève: students[0]?.fullNameFr ?? 'Adam Benali',
                        Type: 'Interne',
                        Origine: classes[0]?.nameFr ?? 'Les Bourgeons',
                        Destination: classes[1]?.nameFr ?? 'Préparatoire',
                        Date: '2026-12-10',
                        Motif: 'Passage de niveau',
                        'N° Certificat': 'TR-2026-009',
                      },
                    ];
              exportRowsToExcel('scolify-transfers-template', lang === 'ar' ? 'نموذج التحويلات' : 'Modele Transferts', sample, headers, lang === 'ar');
            }}
            onExport={() => {
              const headers =
                lang === 'ar'
                  ? ['الرقم التعريفي', 'اسم التلميذ', 'نوع التحويل', 'من فوج / مؤسسة', 'إلى فوج / مؤسسة', 'تاريخ التحويل', 'السبب', 'رقم الشهادة']
                  : ['ID Élève', 'Élève', 'Type', 'Origine', 'Destination', 'Date', 'Motif', 'N° Certificat'];
              const rows = schoolTransfers.map((tr) => {
                const st = allStudents.find((s) => s.id === tr.studentId);
                return lang === 'ar'
                  ? {
                      'الرقم التعريفي': st ? getStudentOfficialId(st) : tr.studentId,
                      'اسم التلميذ': st?.fullNameAr ?? tr.studentId,
                      'نوع التحويل': tr.type === 'intra' ? 'داخلي' : 'بين المؤسسات',
                      'من فوج / مؤسسة': tr.type === 'intra' ? tr.fromClassNameAr : tr.fromSchoolNameAr,
                      'إلى فوج / مؤسسة': tr.type === 'intra' ? tr.toClassNameAr : tr.toSchoolNameAr,
                      'تاريخ التحويل': tr.date,
                      'السبب': tr.reasonAr,
                      'رقم الشهادة': tr.certificateNumber ?? '',
                    }
                  : {
                      'ID Élève': st ? getStudentOfficialId(st) : tr.studentId,
                      Élève: st?.fullNameFr ?? tr.studentId,
                      Type: tr.type === 'intra' ? 'Interne' : 'Inter-écoles',
                      Origine: tr.type === 'intra' ? tr.fromClassNameFr : tr.fromSchoolNameFr,
                      Destination: tr.type === 'intra' ? tr.toClassNameFr : tr.toSchoolNameFr,
                      Date: tr.date,
                      Motif: tr.reasonFr,
                      'N° Certificat': tr.certificateNumber ?? '',
                    };
              });
              exportRowsToExcel('scolify-transfers-archive', lang === 'ar' ? 'أرشيف التحويلات' : 'Transferts', rows, headers, lang === 'ar');
            }}
            onConfirmImport={(rows) => {
              onImportTransfers?.(rows);
            }}
          />
        </div>

        <div className="overflow-x-auto">
          {schoolTransfers.length === 0 ? (
            <div className="py-12 px-6 text-center space-y-2">
              <FileCheck2 className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-500">
                {lang === 'ar'
                  ? 'لا توجد عمليات تحويل مطابقة حالياً.'
                  : 'Aucun transfert enregistré pour ce filtre.'}
              </p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50/80 text-xs text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="py-3 px-5 text-start font-bold">
                    {lang === 'ar' ? 'التلميذ' : 'Élève'}
                  </th>
                  <th className="py-3 px-3 text-start font-bold">
                    {lang === 'ar' ? 'النوع' : 'Type'}
                  </th>
                  <th className="py-3 px-3 text-start font-bold">
                    {lang === 'ar' ? 'من → إلى' : 'De → Vers'}
                  </th>
                  <th className="py-3 px-3 text-start font-bold">
                    {lang === 'ar' ? 'التاريخ' : 'Date'}
                  </th>
                  <th className="py-3 px-5 text-end font-bold">
                    {lang === 'ar' ? 'الشهادة' : 'Certificat'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schoolTransfers.map((tr) => {
                  const st = allStudents.find((s) => s.id === tr.studentId);
                  const stName = st
                    ? lang === 'ar'
                      ? st.fullNameAr
                      : st.fullNameFr
                    : tr.studentId;
                  return (
                    <tr key={tr.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={stName} src={st?.avatarUrl} size="sm" tone="navy" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="font-bold text-slate-900 truncate">{stName}</p>
                              {st && (
                                <span
                                  dir="ltr"
                                  className="px-1.5 py-0.5 rounded bg-[#1E3A8A]/10 text-[#1E3A8A] font-mono text-[10px] font-bold shrink-0"
                                >
                                  {getStudentOfficialId(st)}
                                </span>
                              )}
                            </div>
                            {tr.certificateNumber && (
                              <p dir="ltr" className="text-[10px] font-mono text-slate-500 text-start">
                                {tr.certificateNumber}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            tr.type === 'intra'
                              ? 'bg-[#0D9488]/12 text-[#0F766E]'
                              : 'bg-[#F59E0B]/15 text-[#92400E]'
                          }`}
                        >
                          {tr.type === 'intra'
                            ? lang === 'ar'
                              ? 'داخلي'
                              : 'Interne'
                            : lang === 'ar'
                            ? 'بين المؤسسات'
                            : 'Inter-écoles'}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-700">
                        <span className="font-semibold">
                          {lang === 'ar' ? tr.fromClassNameAr : tr.fromClassNameFr}
                        </span>
                        <span className="mx-1.5 text-slate-400">→</span>
                        <span className="font-bold text-[#1E3A8A]">
                          {tr.type === 'intra'
                            ? lang === 'ar'
                              ? tr.toClassNameAr
                              : tr.toClassNameFr
                            : lang === 'ar'
                            ? tr.toSchoolNameAr
                            : tr.toSchoolNameFr}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatShortDate(tr.date, lang)}
                      </td>
                      <td className="py-3.5 px-5 text-end whitespace-nowrap">
                        {st && (
                          <button
                            type="button"
                            onClick={() => onPrintCertificate(st, tr)}
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#1E3A8A] text-white text-xs font-bold hover:bg-[#172554]"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>{lang === 'ar' ? 'طباعة' : 'PDF'}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
};
